"use client"

import { Suspense, useState } from "react"
import { MapPin, Search } from "lucide-react"

import { JobBadges } from "@/components/job-badges"
import { JobModal, openJob } from "@/components/job-modal"
import { SaveButton } from "@/components/save-button"
import { SortSelect, type Sort } from "@/components/sort-select"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  byHighestPay,
  byNewest,
  categories,
  formatPay,
  formatPosted,
  jobs,
  jobTypes,
  type Category,
  type Job,
  type JobType,
} from "@/data/jobs"
import { useSavedJobs } from "@/lib/saved-jobs"
import { cn } from "@/lib/utils"

/** Hospitality shows hotel jobs too. Event jobs still come first in "Featured". */
function isUnder(category: Category, job: Job) {
  return (
    job.category === category ||
    (category === "Hospitality" && job.category === "Hotels & Casinos")
  )
}

export function JobBoard() {
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState<Category | null>(null)
  const [types, setTypes] = useState<JobType[]>([])
  const [cptOnly, setCptOnly] = useState(false)
  const [entryOnly, setEntryOnly] = useState(false)
  const [remoteOnly, setRemoteOnly] = useState(false)
  const [savedOnly, setSavedOnly] = useState(false)
  const [sort, setSort] = useState<Sort>("featured")

  const { savedIds } = useSavedJobs()
  // Counts listed jobs only, in case a saved one has been taken down.
  const savedCount = jobs.filter((job) => savedIds.includes(job.id)).length

  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const matches = jobs.filter((job) => {
    const text = [job.title, job.company, job.location, ...job.skills]
      .join(" ")
      .toLowerCase()
    return (
      words.every((word) => text.includes(word)) &&
      (category === null || isUnder(category, job)) &&
      (types.length === 0 || (job.type && types.includes(job.type))) &&
      (!cptOnly || job.cptEligible) &&
      (!entryOnly || job.entryLevel) &&
      (!remoteOnly || job.remote) &&
      (!savedOnly || savedIds.includes(job.id))
    )
  })
  if (sort === "newest") matches.sort(byNewest)
  if (sort === "pay") matches.sort(byHighestPay)

  const filtered =
    words.length > 0 ||
    category !== null ||
    types.length > 0 ||
    cptOnly ||
    entryOnly ||
    remoteOnly ||
    savedOnly

  function toggleType(type: JobType) {
    setTypes((current) =>
      current.includes(type)
        ? current.filter((t) => t !== type)
        : [...current, type]
    )
  }

  function clearFilters() {
    setQuery("")
    setCategory(null)
    setTypes([])
    setCptOnly(false)
    setEntryOnly(false)
    setRemoteOnly(false)
    setSavedOnly(false)
  }

  return (
    <main className="pt-12 sm:pt-20">
      <div className="relative">
        <Search
          aria-hidden
          strokeWidth={1.5}
          className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          aria-label="Search jobs"
          placeholder="Title, company, location or skill"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-14 rounded-md bg-card pr-5 pl-13 text-base md:text-base [&::-webkit-search-cancel-button]:grayscale"
        />
      </div>

      <div className="flex flex-col gap-5 pt-8">
        <div
          role="group"
          aria-label="Category"
          className="flex flex-wrap gap-2.5"
        >
          <FilterButton
            pressed={category === null}
            onClick={() => setCategory(null)}
          >
            All
          </FilterButton>
          {categories.map((c) => (
            <FilterButton
              key={c}
              pressed={category === c}
              onClick={() => setCategory(c)}
            >
              {c}
            </FilterButton>
          ))}
        </div>
        <div
          role="group"
          aria-label="More filters"
          className="flex flex-wrap gap-2.5"
        >
          <FilterButton
            pressed={entryOnly}
            onClick={() => setEntryOnly(!entryOnly)}
          >
            Entry-Level
          </FilterButton>
          <FilterButton
            pressed={cptOnly}
            onClick={() => setCptOnly(!cptOnly)}
            className="border-gold italic"
          >
            CPT-Eligible
          </FilterButton>
          <FilterButton
            pressed={remoteOnly}
            onClick={() => setRemoteOnly(!remoteOnly)}
          >
            Remote Only
          </FilterButton>
          {jobTypes.map((type) => (
            <FilterButton
              key={type}
              pressed={types.includes(type)}
              onClick={() => toggleType(type)}
            >
              {type}
            </FilterButton>
          ))}
          <FilterButton
            pressed={savedOnly}
            onClick={() => setSavedOnly(!savedOnly)}
          >
            Saved ({savedCount})
          </FilterButton>
        </div>
      </div>

      <div className="mt-12 mb-5 flex min-h-10 items-center justify-between gap-4 sm:mt-16">
        <div className="flex flex-wrap items-center gap-x-5">
          <p role="status" className="text-muted-foreground">
            {matches.length} {matches.length === 1 ? "job" : "jobs"}
          </p>
          {filtered && (
            <Button
              variant="link"
              onClick={clearFilters}
              className="px-0 text-bronze underline"
            >
              Clear filters
            </Button>
          )}
        </div>
        <SortSelect value={sort} onChange={setSort} />
      </div>

      {matches.length > 0 ? (
        <ul
          aria-label="Jobs"
          className="grid gap-5 md:grid-cols-2 md:gap-6 xl:grid-cols-3"
        >
          {matches.map((job) => (
            <li key={job.id}>
              <JobCard job={job} />
            </li>
          ))}
        </ul>
      ) : savedOnly && savedCount === 0 ? (
        <EmptyState title="No saved jobs yet">
          Select the bookmark on any job to keep it here. Saved jobs stay in
          this browser.
        </EmptyState>
      ) : (
        <EmptyState title="No jobs match">
          Try fewer filters or a different search.
        </EmptyState>
      )}

      <Suspense fallback={null}>
        <JobModal />
      </Suspense>
    </main>
  )
}

function EmptyState({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 border-t py-12">
      <p className="font-heading text-4xl leading-tight font-medium">{title}</p>
      <p className="max-w-[60ch] leading-relaxed text-muted-foreground">
        {children}
      </p>
    </div>
  )
}

function FilterButton({
  pressed,
  className,
  ...props
}: React.ComponentProps<typeof Button> & { pressed: boolean }) {
  return (
    <Button
      variant="outline"
      aria-pressed={pressed}
      className={cn(
        "h-10 rounded-md border-input bg-transparent px-4 font-normal hover:border-bronze hover:bg-transparent aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground",
        className
      )}
      {...props}
    />
  )
}

function JobCard({ job }: { job: Job }) {
  return (
    <Card className="relative h-full gap-6 rounded-md border ring-0 transition-colors duration-300 [--card-spacing:--spacing(6)] hover:border-bronze/60 sm:[--card-spacing:--spacing(7)]">
      <CardHeader className="gap-3">
        <div className="-mt-2.5 -mr-2.5 flex items-center justify-between gap-4">
          <p className="text-muted-foreground">
            {formatPosted(job.postedAt)}
          </p>
          <SaveButton job={job} className="relative z-10" />
        </div>
        <CardTitle className="text-3xl lining-nums leading-[1.1] font-semibold text-balance">
          <h2>
            {/* The ::after covers the card, so a click anywhere opens the job.
                Other controls sit above it with z-10. */}
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => openJob(job.id)}
              className="cursor-pointer text-left text-balance outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:ring-3 focus-visible:after:ring-ring/50 focus-visible:after:ring-inset"
            >
              {job.title}
            </button>
          </h2>
        </CardTitle>
        <CardDescription className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="text-foreground">{job.company}</span>
          <span className="flex items-center gap-1.5">
            <MapPin aria-hidden strokeWidth={1.5} className="size-4 shrink-0" />
            {job.location}
          </span>
        </CardDescription>
      </CardHeader>

      <CardContent className="mt-auto flex flex-col gap-4">
        {job.skills.length > 0 && (
          <p className="text-muted-foreground">{job.skills.join(", ")}</p>
        )}
        <JobBadges job={job} />
      </CardContent>

      <CardFooter className="mx-(--card-spacing) justify-between gap-4 rounded-none bg-transparent px-0 py-5">
        <p className="text-base leading-snug">{formatPay(job.pay)}</p>
        <a
          href={job.applyUrl}
          target="_blank"
          rel="noreferrer"
          className={cn(
            buttonVariants(),
            "relative z-10 h-10 rounded-md px-5 hover:bg-bronze"
          )}
        >
          Apply Now
          <span className="sr-only">
            : {job.title}, {job.company}
          </span>
        </a>
      </CardFooter>
    </Card>
  )
}
