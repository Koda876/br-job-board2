"use client"

import { Bookmark } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { Job } from "@/data/jobs"
import { useSavedJobs } from "@/lib/saved-jobs"
import { cn } from "@/lib/utils"

export function SaveButton({
  job,
  className,
}: {
  job: Job
  className?: string
}) {
  const { savedIds, toggleSaved } = useSavedJobs()
  const saved = savedIds.includes(job.id)

  return (
    <Button
      variant="ghost"
      aria-pressed={saved}
      aria-label={`Save ${job.title}, ${job.company}`}
      onClick={(event) => {
        event.stopPropagation()
        toggleSaved(job.id)
      }}
      className={cn(
        "size-10 rounded-md p-0 text-muted-foreground hover:bg-transparent hover:text-bronze aria-pressed:text-bronze",
        className
      )}
    >
      <Bookmark
        aria-hidden
        strokeWidth={1.5}
        className={cn("size-5", saved && "fill-current")}
      />
    </Button>
  )
}
