import { cookies } from "next/headers"
import { ApiError, GoogleGenAI } from "@google/genai"

import {
  buildContents,
  clean,
  cleanList,
  SYSTEM_INSTRUCTION,
} from "@/lib/tailor-prompt"
import {
  DAILY_LIMIT,
  JOB_AD_LIMIT,
  RESUME_LIMIT,
  type TailoredResume,
} from "@/lib/tailor-resume"

// Seconds until Vercel stops this route. Gemini gets a little less, so the
// visitor sees our message and not Vercel's error page.
export const maxDuration = 120
const TIMEOUT_MS = 110_000

const MODEL = "gemini-3.8-flash"
const USAGE_COOKIE = "tailor_daily_usage"

const textList = (minItems: number, maxItems: number) => ({
  type: "array",
  items: { type: "string" },
  minItems,
  maxItems,
})

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    matchSummary: { type: "string" },
    keywordsToAdd: textList(5, 8),
    tailoredBullets: textList(4, 6),
    coverNote: { type: "string" },
  },
  required: ["matchSummary", "keywordsToAdd", "tailoredBullets", "coverNote"],
}

const fail = (status: number, error: string) =>
  Response.json({ error }, { status })

/** True when the request comes from a page on this site. */
function isSameOrigin(request: Request) {
  const host = request.headers.get("host")
  return ["origin", "referer"].some((name) => {
    const url = URL.parse(request.headers.get(name) ?? "")
    if (!url) return false
    const isLocal = ["localhost", "127.0.0.1"].includes(url.hostname)
    return (
      url.host === host || (isLocal && process.env.NODE_ENV === "development")
    )
  })
}

const today = () => new Date().toISOString().slice(0, 10)

/** Answers this visitor got today. A missing, old or broken cookie is 0. */
async function readUsage() {
  const cookie = (await cookies()).get(USAGE_COOKIE)
  try {
    const usage: unknown = JSON.parse(cookie?.value ?? "")
    if (!isRecord(usage) || usage.date !== today()) return 0
    const count = Number(usage.count)
    return Number.isInteger(count) && count > 0 ? count : 0
  } catch {
    return 0
  }
}

async function saveUsage(count: number) {
  const store = await cookies()
  store.set(USAGE_COOKIE, JSON.stringify({ date: today(), count }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/tailor-resume",
    maxAge: 24 * 60 * 60,
  })
}

const remainingAfter = (count: number) => Math.max(0, DAILY_LIMIT - count)

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

/** Checks Gemini's answer, because a cut-off answer is not valid JSON. */
function readAnswer(text: string | undefined): TailoredResume | null {
  let answer: unknown
  try {
    answer = JSON.parse(text ?? "")
  } catch {
    return null
  }
  if (!isRecord(answer)) return null

  const result = {
    matchSummary: clean(answer.matchSummary),
    keywordsToAdd: cleanList(answer.keywordsToAdd),
    tailoredBullets: cleanList(answer.tailoredBullets),
    coverNote: clean(answer.coverNote, 10_000),
  }
  return Object.values(result).every((value) => value.length > 0)
    ? result
    : null
}

/** When Gemini takes requests again, to the minute, or null if it won't say. */
function readOpeningTime(message: string) {
  const seconds = Number(/"retryDelay":\s*"(\d+)/.exec(message)?.[1])
  if (!seconds) return null
  const minute = 60_000
  const time = Date.now() + seconds * 1000
  return new Date(Math.round(time / minute) * minute).toISOString()
}

function explainFailure(error: unknown, timedOut: boolean) {
  if (timedOut) {
    return fail(504, "Gemini took too long to answer. Try again.")
  }
  if (error instanceof ApiError) {
    if (error.status === 429) {
      // The free plan has a small daily limit as well as one per minute.
      if (error.message.includes("PerDay")) {
        return Response.json(
          {
            error: "Today's free Gemini limit is used up.",
            geminiOpensAt: readOpeningTime(error.message),
          },
          { status: 429 }
        )
      }
      return fail(
        429,
        "Too many requests to Gemini right now. Wait a minute and try again."
      )
    }
    if (
      error.status === 401 ||
      error.status === 403 ||
      /api key/i.test(error.message)
    ) {
      return fail(
        500,
        "Gemini did not accept the API key. Check GEMINI_API_KEY in .env.local."
      )
    }
    if (error.status >= 500) {
      return fail(503, "Gemini is busy right now. Try again in a minute.")
    }
  }
  return fail(502, "Gemini could not finish this. Try again in a minute.")
}

export async function GET() {
  return Response.json({
    remainingToday: remainingAfter(await readUsage()),
    limit: DAILY_LIMIT,
  })
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return fail(403, "This tool only works from the job directory website.")
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim()
  if (!apiKey || apiKey === "PASTE_KEY_HERE") {
    return fail(
      500,
      "Resume tailoring is not set up yet. Add your Gemini API key as GEMINI_API_KEY in .env.local."
    )
  }

  const used = await readUsage()
  if (used >= DAILY_LIMIT) {
    return Response.json(
      {
        error: `You've used all ${DAILY_LIMIT} free resume tailors for today. Come back tomorrow!`,
        remainingToday: 0,
      },
      { status: 429 }
    )
  }

  const body: unknown = await request.json().catch(() => null)
  if (!isRecord(body)) return fail(400, "The request could not be read.")

  const { resumeText, job, extraJobDescription } = body
  if (typeof resumeText !== "string" || !resumeText.trim()) {
    return fail(400, "Paste your resume first.")
  }
  if (resumeText.length >= RESUME_LIMIT) {
    return fail(
      400,
      `Your resume is too long. Keep it under ${RESUME_LIMIT.toLocaleString("en-US")} characters.`
    )
  }
  if (!isRecord(job) || !clean(job.title) || !clean(job.company)) {
    return fail(400, "Pick a job first.")
  }

  const jobAd = clean(extraJobDescription, JOB_AD_LIMIT)
  const timeout = AbortSignal.timeout(TIMEOUT_MS)
  try {
    const response = await new GoogleGenAI({ apiKey }).models.generateContent({
      model: MODEL,
      contents: buildContents(job, jobAd, resumeText),
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseJsonSchema: RESPONSE_SCHEMA,
        // Also stops when the visitor closes the job.
        abortSignal: AbortSignal.any([request.signal, timeout]),
      },
    })
    const result = readAnswer(response.text)
    if (!result) {
      console.error(
        "Gemini gave no usable answer:",
        response.candidates?.[0]?.finishReason ??
          response.promptFeedback?.blockReason
      )
      return fail(502, "Gemini gave an incomplete answer. Try again.")
    }
    // Only a finished answer counts toward the daily limit.
    await saveUsage(used + 1)
    return Response.json({
      ...result,
      remainingToday: remainingAfter(used + 1),
    })
  } catch (error) {
    if (!request.signal.aborted) console.error("Gemini request failed:", error)
    return explainFailure(error, timeout.aborted)
  }
}
