import type { Metadata } from "next"
import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { site } from "@/data/jobs"
import { placeGroups } from "@/data/places"
import { cn } from "@/lib/utils"

const title = "Places to Look"
const intro =
  "Job boards and company hiring pages in and around Baton Rouge. Check them for jobs that are not in the directory yet."

export const metadata: Metadata = {
  title: `${title} | ${site.title}`,
  description: intro,
}

export default function PlacesPage() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-5 pt-8 pb-20 sm:px-8 sm:pt-12 sm:pb-28">
      <header>
        <h1 className="border-y border-input py-7 text-center font-heading text-5xl leading-none font-medium tracking-tight text-balance sm:py-10 sm:text-8xl">
          {title}
        </h1>
        <div className="flex flex-col items-center gap-6 pt-6 text-center sm:flex-row sm:justify-between sm:gap-10 sm:text-left">
          <p className="max-w-[80ch] leading-relaxed text-balance text-muted-foreground">
            {intro}
          </p>
          <Link
            href="/"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "h-11 rounded-md border-foreground bg-transparent px-5 hover:border-bronze hover:bg-bronze hover:text-primary-foreground"
            )}
          >
            Back to Jobs
          </Link>
        </div>
      </header>

      <main className="pt-12 sm:pt-20">
        <nav aria-label="Groups" className="flex flex-wrap gap-2.5">
          {placeGroups.map((group) => (
            <a
              key={group.id}
              href={`#${group.id}`}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "h-10 rounded-md border-input bg-transparent px-4 font-normal hover:border-bronze hover:bg-transparent"
              )}
            >
              {group.title}
            </a>
          ))}
        </nav>

        {placeGroups.map((group) => (
          <section
            key={group.id}
            id={group.id}
            aria-labelledby={`${group.id}-title`}
            className="mt-12 grid scroll-mt-6 gap-x-10 gap-y-7 border-t border-input pt-7 sm:mt-16 lg:grid-cols-[1fr_3fr]"
          >
            <h2
              id={`${group.id}-title`}
              className="font-heading text-4xl leading-[1.05] font-semibold text-balance"
            >
              {group.title}
            </h2>
            <ul className="grid gap-x-10 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">
              {group.places.map((place) => (
                <li key={place.name}>
                  <a
                    href={place.url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-sm text-lg leading-snug font-medium underline decoration-input underline-offset-4 outline-none hover:text-bronze hover:decoration-bronze focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {place.name}
                  </a>
                  <p className="pt-1 leading-relaxed text-muted-foreground">
                    {place.note}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </div>
  )
}
