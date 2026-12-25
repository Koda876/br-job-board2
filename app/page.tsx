import Link from "next/link"

import { JobBoard } from "@/components/job-board"
import { buttonVariants } from "@/components/ui/button"
import { site } from "@/data/jobs"
import { cn } from "@/lib/utils"

const headerButton = cn(
  buttonVariants({ variant: "outline" }),
  "h-11 rounded-md border-foreground bg-transparent px-5 hover:border-bronze hover:bg-bronze hover:text-primary-foreground"
)

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-5 pt-8 pb-20 sm:px-8 sm:pt-12 sm:pb-28">
      <header>
        <h1 className="border-y border-input py-7 text-center font-heading text-5xl leading-none font-medium tracking-tight text-balance sm:py-10 sm:text-8xl">
          {site.title}
        </h1>
        <div className="flex flex-col items-center gap-6 pt-6 text-center sm:flex-row sm:justify-between sm:gap-10 sm:text-left">
          <p className="max-w-[80ch] leading-relaxed text-balance text-muted-foreground">
            {site.tagline}
          </p>
          <div className="flex shrink-0 flex-wrap justify-center gap-3">
            <Link href="/places" className={headerButton}>
              Places to Look
            </Link>
            <a href={site.postJobUrl} className={headerButton}>
              Post a Job
            </a>
          </div>
        </div>
      </header>

      <JobBoard />
    </div>
  )
}
