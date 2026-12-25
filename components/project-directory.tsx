"use client"

import { useState } from "react"
import { ChevronDown, Search } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Project } from "@/lib/projects"

type Props = {
  projects: Project[]
  /** Name and intro, shown above the search box. */
  children: React.ReactNode
  footer?: React.ReactNode
}

export function ProjectDirectory({ projects, children, footer }: Props) {
  const [query, setQuery] = useState("")
  const [tag, setTag] = useState<string | null>(null)

  const tags = [...new Set(projects.flatMap((p) => p.tags))].sort()
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)

  const matches = projects.filter((p) => {
    const text = [p.title, p.summary, p.details, p.year, ...p.tags]
      .join(" ")
      .toLowerCase()
    return (
      (tag === null || p.tags.includes(tag)) &&
      words.every((word) => text.includes(word))
    )
  })
  const years = [...new Set(matches.map((p) => p.year))].sort((a, b) => b - a)

  function reset() {
    setQuery("")
    setTag(null)
  }

  return (
    <div className="flex-1 p-3 lg:grid lg:grid-cols-[minmax(20rem,26rem)_1fr] lg:gap-16 lg:p-4">
      <header className="flex flex-col gap-10 rounded-3xl bg-sign p-6 text-sign-foreground sm:p-8 lg:sticky lg:top-4 lg:h-[calc(100dvh-2rem)] lg:overflow-y-auto">
        {children}

        <div className="flex flex-col gap-5 lg:mt-auto">
          <div className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-sign"
            />
            <Input
              type="search"
              aria-label="Search projects"
              placeholder="Search projects"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-11 border-transparent bg-sign-foreground pl-10 text-sign placeholder:text-sign/75 focus-visible:border-transparent focus-visible:ring-sign-accent md:text-base"
            />
          </div>

          <div
            role="group"
            aria-label="Filter by tag"
            className="flex flex-wrap gap-2"
          >
            {[null, ...tags].map((t) => (
              <Button
                key={t ?? "all"}
                aria-pressed={tag === t}
                onClick={() => setTag(t)}
                className="h-9 rounded-full border-sign-foreground/40 bg-transparent px-3.5 text-sign-foreground hover:bg-sign-foreground/15 focus-visible:ring-sign-accent aria-pressed:border-sign-accent aria-pressed:bg-sign-accent aria-pressed:text-sign"
              >
                {t ?? "All"}
              </Button>
            ))}
          </div>
        </div>

        {footer}
      </header>

      <main className="px-3 py-12 sm:px-5 lg:max-w-4xl lg:py-8">
        <h2 className="sr-only">Projects</h2>
        <p role="status" className="mb-10 text-muted-foreground">
          {matches.length} {matches.length === 1 ? "project" : "projects"}
        </p>

        {matches.length === 0 && (
          <div className="flex flex-col items-start gap-5">
            <p className="text-2xl font-semibold">
              No projects match this search.
            </p>
            <Button onClick={reset} className="h-10 px-4">
              Show all projects
            </Button>
          </div>
        )}

        {years.map((year) => (
          <section
            key={year}
            aria-labelledby={`year-${year}`}
            className="mb-14 sm:grid sm:grid-cols-[5rem_1fr] sm:gap-6"
          >
            <h3
              id={`year-${year}`}
              className="mb-2 text-xl font-semibold text-link sm:mb-0 sm:pt-5"
            >
              {year}
            </h3>
            <ul>
              {matches
                .filter((p) => p.year === year)
                .map((p) => (
                  <li key={p.slug}>
                    <ProjectRow project={p} />
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </main>
    </div>
  )
}

function ProjectRow({ project }: { project: Project }) {
  const links = [
    { label: "Visit site", href: project.liveUrl },
    { label: "View code", href: project.codeUrl },
  ].filter((l) => l.href)

  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-start justify-between gap-4 rounded-xl py-3 outline-none focus-visible:ring-3 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <span className="flex flex-col gap-2">
          <span className="text-3xl leading-tight font-extrabold tracking-tight group-open:text-link sm:text-5xl">
            {project.title}
          </span>
          <span className="max-w-[60ch] text-lg text-muted-foreground">
            {project.summary}
          </span>
        </span>
        <ChevronDown
          aria-hidden
          className="mt-2 size-6 shrink-0 text-link transition-transform group-open:rotate-180 motion-reduce:transition-none sm:mt-4"
        />
      </summary>

      <div className="flex flex-col gap-5 pt-2 pb-8">
        <p className="max-w-[65ch] text-lg leading-relaxed">
          {project.details}
        </p>
        <ul aria-label="Tags" className="flex flex-wrap gap-2">
          {project.tags.map((t) => (
            <li key={t}>
              <Badge variant="secondary" className="h-7 px-3 text-sm">
                {t}
              </Badge>
            </li>
          ))}
        </ul>
        {links.length > 0 && (
          <div className="flex flex-wrap gap-5">
            {links.map((l) => (
              <a
                key={l.label}
                href={l.href}
                className="font-semibold text-link underline underline-offset-4"
              >
                {l.label}
                <span className="sr-only">: {project.title}</span>
              </a>
            ))}
          </div>
        )}
      </div>
    </details>
  )
}
