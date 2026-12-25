"use client"

import { useEffect, useRef, useState } from "react"
import { Collapsible } from "@base-ui/react/collapsible"
import { Check, ChevronDown, Copy, LoaderCircle } from "lucide-react"

import { ResumePdf } from "@/components/resume-pdf"
import { Button } from "@/components/ui/button"
import type { Job } from "@/data/jobs"
import { useSavedResume } from "@/lib/saved-resume"
import { buildChatPrompt } from "@/lib/tailor-prompt"
import {
  DAILY_LIMIT,
  JOB_AD_LIMIT,
  RESUME_LIMIT,
  type TailoredResume,
} from "@/lib/tailor-resume"
import { useCopy } from "@/lib/use-copy"
import { cn } from "@/lib/utils"

const NO_ANSWER = "Something went wrong. Check your connection and try again."

/** Says when Gemini takes requests again, on the visitor's own clock. */
function describeOpening(opensAt: string | null) {
  if (!opensAt) return "It opens again at midnight Pacific time."
  const date = new Date(opensAt)
  const time = date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  })
  const isToday = date.toDateString() === new Date().toDateString()
  return `It opens again ${isToday ? "" : "tomorrow "}at ${time}.`
}

export function TailorResume({ job }: { job: Job }) {
  const { resume, saveResume } = useSavedResume()
  const [pdfName, setPdfName] = useState<string | null>(null)
  const [jobAd, setJobAd] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<TailoredResume | null>(null)
  /** Null until the server answers. The server enforces the limit either way. */
  const [remaining, setRemaining] = useState<number | null>(null)
  /** True when the last try got no answer. */
  const [failed, setFailed] = useState(false)
  /** True when the whole site is out of free Gemini requests for the day. */
  const [geminiClosed, setGeminiClosed] = useState(false)
  const promptCopy = useCopy()
  const request = useRef<AbortController | null>(null)

  // Stops the request when the job closes.
  useEffect(() => () => request.current?.abort(), [])

  function editResume(text: string) {
    saveResume(text)
    // An empty box no longer holds the PDF's text.
    if (!text) setPdfName(null)
  }

  async function loadRemaining() {
    try {
      const response = await fetch("/api/tailor-resume", { cache: "no-store" })
      if (response.ok) setRemaining((await response.json()).remainingToday)
    } catch {
      // Without a count the button still works.
    }
  }

  async function tailor(event: React.FormEvent) {
    event.preventDefault()
    if (loading) return
    if (!resume.trim()) return setError("Paste your resume first.")
    if (resume.length >= RESUME_LIMIT) {
      return setError(
        `Your resume is too long. Keep it under ${RESUME_LIMIT.toLocaleString("en-US")} characters.`
      )
    }

    const controller = new AbortController()
    request.current = controller
    setError(null)
    setFailed(false)
    setLoading(true)
    try {
      const response = await fetch("/api/tailor-resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeText: resume,
          job,
          extraJobDescription: jobAd.trim() || undefined,
        }),
        signal: controller.signal,
      })
      const data = await response.json()
      if (typeof data.remainingToday === "number") {
        setRemaining(data.remainingToday)
      }
      const closed = data.geminiOpensAt !== undefined
      setGeminiClosed(closed)
      setFailed(!response.ok)
      if (response.ok) setResult(data)
      else if (closed) {
        setError(`${data.error} ${describeOpening(data.geminiOpensAt)}`)
      } else setError(data.error ?? NO_ANSWER)
    } catch {
      if (!controller.signal.aborted) {
        setError(NO_ANSWER)
        setFailed(true)
      }
    } finally {
      setLoading(false)
    }
  }

  function copyPrompt() {
    if (!resume.trim()) return setError("Paste your resume first.")
    promptCopy.copy(buildChatPrompt(job, jobAd.trim(), resume))
  }

  const PromptIcon = promptCopy.status === "copied" ? Check : Copy

  return (
    <Collapsible.Root
      className="mt-8 border-t"
      onOpenChange={(open) => {
        if (open) loadRemaining()
      }}
    >
      <h3>
        <Collapsible.Trigger className="group flex w-full cursor-pointer items-center justify-between gap-4 rounded-md py-5 text-left font-heading text-2xl leading-tight font-semibold transition-colors outline-none hover:text-bronze focus-visible:ring-3 focus-visible:ring-ring/50 sm:text-3xl">
          Tailor My Resume
          <ChevronDown
            aria-hidden
            strokeWidth={1.5}
            className="size-5 shrink-0 text-bronze transition-transform duration-200 group-data-panel-open:rotate-180 motion-reduce:transition-none"
          />
        </Collapsible.Trigger>
      </h3>

      {/* The side padding leaves room for focus rings, which the panel clips. */}
      <Collapsible.Panel className="-mx-1 h-(--collapsible-panel-height) overflow-hidden px-1 transition-[height] duration-200 data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none">
        <form onSubmit={tailor} className="flex flex-col gap-6 pt-1 pb-8">
          <div>
            <div className="flex min-h-10 items-center justify-between gap-4">
              <label htmlFor="resume" className="font-medium">
                Your resume
              </label>
              {resume && (
                <Button
                  variant="ghost"
                  aria-label="Clear your resume"
                  onClick={() => editResume("")}
                  className="-mr-3 h-10 rounded-md px-3 font-normal text-muted-foreground hover:bg-transparent hover:text-bronze"
                >
                  Clear
                </Button>
              )}
            </div>
            <ResumePdf
              fileName={pdfName}
              onRead={(text, fileName) => {
                saveResume(text)
                setPdfName(fileName)
              }}
            />
            <TextArea
              id="resume"
              aria-describedby="resume-note"
              placeholder="Paste your resume here as plain text"
              value={resume}
              onChange={(event) => editResume(event.target.value)}
              className="h-48"
            />
            {resume.length >= RESUME_LIMIT && (
              <p className="pt-2 leading-relaxed text-terracotta">
                Your resume is {resume.length.toLocaleString("en-US")}{" "}
                characters long. Shorten it to under{" "}
                {RESUME_LIMIT.toLocaleString("en-US")} before you tailor it.
              </p>
            )}
            <p
              id="resume-note"
              className="pt-2 text-sm leading-relaxed text-muted-foreground"
            >
              Saved only in your browser. Tip: leave out your home address or
              phone number.
            </p>
          </div>

          {job.requirements.length === 0 && (
            <div>
              <label htmlFor="job-ad" className="block pb-2 font-medium">
                Job description{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </label>
              <TextArea
                id="job-ad"
                maxLength={JOB_AD_LIMIT}
                placeholder="Paste job description from the link for better results"
                value={jobAd}
                onChange={(event) => setJobAd(event.target.value)}
                className="h-28"
              />
            </div>
          )}

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
              <Button
                type="submit"
                disabled={remaining === 0}
                aria-disabled={loading}
                className="h-11 rounded-md px-6 hover:bg-bronze aria-disabled:cursor-default aria-disabled:hover:bg-primary"
              >
                {loading && (
                  <LoaderCircle
                    aria-hidden
                    strokeWidth={1.5}
                    className="animate-spin motion-reduce:animate-none"
                  />
                )}
                {loading ? "Tailoring" : "Tailor for This Role"}
              </Button>
              {remaining !== null && !geminiClosed && (
                <p className="text-sm lining-nums text-muted-foreground">
                  {remaining} of {DAILY_LIMIT} tailors left today
                </p>
              )}
            </div>
            {loading && (
              <p
                role="status"
                className="max-w-[65ch] leading-relaxed text-muted-foreground"
              >
                Tailoring your resume... this usually takes 30–50 seconds.
                Please keep this tab open.
              </p>
            )}
            {error && (
              <p role="alert" className="leading-relaxed text-terracotta">
                {error}
              </p>
            )}
            {!loading && (failed || remaining === 0) && (
              <div className="flex flex-col gap-3 pb-2">
                <p className="max-w-[65ch] leading-relaxed">
                  You can still do this for free. Copy the prompt and paste it
                  into your own AI app, such as Gemini or ChatGPT. It includes
                  your resume and this job.
                </p>
                <Button
                  variant="outline"
                  onClick={copyPrompt}
                  className="h-11 min-w-40 rounded-md border-input bg-transparent px-5 hover:border-bronze hover:bg-transparent sm:self-start"
                >
                  <PromptIcon aria-hidden strokeWidth={1.5} />
                  <span aria-live="polite">
                    {promptCopy.status === "idle"
                      ? "Copy Prompt"
                      : copyLabel[promptCopy.status]}
                  </span>
                </Button>
              </div>
            )}
            <p className="max-w-[65ch] text-sm leading-relaxed text-muted-foreground">
              This sends your resume to Google Gemini. On its free plan, Google
              may use it to improve its products.
            </p>
          </div>
        </form>

        {result && <Results result={result} stale={loading} />}
      </Collapsible.Panel>
    </Collapsible.Root>
  )
}

function Results({
  result,
  stale,
}: {
  result: TailoredResume
  /** True while a newer answer is on its way. */
  stale: boolean
}) {
  return (
    <div
      className={cn(
        "pb-8 transition-opacity duration-200 motion-reduce:transition-none",
        stale && "opacity-50"
      )}
    >
      <p role="status" className="pb-5 text-muted-foreground">
        Written by AI. Check every line before you use it.
      </p>
      <Block title="Match Summary" copyText={result.matchSummary}>
        <p>{result.matchSummary}</p>
      </Block>
      <Block title="Keywords to Add" copyText={result.keywordsToAdd.join(", ")}>
        <ul className="flex flex-wrap gap-2">
          {result.keywordsToAdd.map((keyword) => (
            <li key={keyword} className="rounded-sm border px-2.5 py-0.5">
              {keyword}
            </li>
          ))}
        </ul>
        <p className="pt-3 text-sm text-muted-foreground">
          Only add the ones that are true for you.
        </p>
      </Block>
      <Block
        title="Tailored Bullets"
        copyText={result.tailoredBullets.join("\n")}
      >
        <ul className="list-disc space-y-2 pl-5 marker:text-bronze">
          {result.tailoredBullets.map((bullet) => (
            <li key={bullet}>{bullet}</li>
          ))}
        </ul>
      </Block>
      <Block title="Cover Note" copyText={result.coverNote}>
        <p className="whitespace-pre-line">{result.coverNote}</p>
      </Block>
    </div>
  )
}

function Block({
  title,
  copyText,
  children,
}: {
  title: string
  copyText: string
  children: React.ReactNode
}) {
  return (
    <section className="border-t py-5">
      <div className="flex items-center justify-between gap-4 pb-2">
        <h4 className="font-heading text-2xl leading-tight font-semibold">
          {title}
        </h4>
        <CopyButton title={title} text={copyText} />
      </div>
      <div className="max-w-[65ch] leading-relaxed">{children}</div>
    </section>
  )
}

const copyLabel = {
  idle: "Copy",
  copied: "Copied!",
  failed: "Couldn't copy",
}

function CopyButton({ title, text }: { title: string; text: string }) {
  const { status, copy } = useCopy()
  const Icon = status === "copied" ? Check : Copy

  return (
    <Button
      variant="ghost"
      onClick={() => copy(text)}
      className="-mr-3 h-10 rounded-md px-3 font-normal text-muted-foreground hover:bg-transparent hover:text-bronze"
    >
      <Icon aria-hidden strokeWidth={1.5} />
      <span aria-live="polite">{copyLabel[status]}</span>
      <span className="sr-only">{title}</span>
    </Button>
  )
}

function TextArea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "block w-full resize-y rounded-md border border-input bg-transparent px-4 py-3 leading-relaxed transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
        className
      )}
      {...props}
    />
  )
}
