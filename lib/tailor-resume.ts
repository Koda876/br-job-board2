/** Limits for the text people paste in, in characters. */
export const RESUME_LIMIT = 15_000
export const JOB_AD_LIMIT = 15_000

/** Finished answers each visitor can get per day, in UTC. */
export const DAILY_LIMIT = 3

/** What /api/tailor-resume sends back. */
export type TailoredResume = {
  matchSummary: string
  keywordsToAdd: string[]
  tailoredBullets: string[]
  /** Paragraphs are separated by a blank line. */
  coverNote: string
}
