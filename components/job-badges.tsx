import { Badge } from "@/components/ui/badge"
import type { Category, Job } from "@/data/jobs"
import { cn } from "@/lib/utils"

const categoryTone: Record<Category, string> = {
  "Civil Engineering": "bg-slate/10 text-slate",
  Tech: "bg-slate/10 text-slate",
  Insurance: "bg-olive/10 text-olive",
  Hospitality: "bg-olive/10 text-olive",
  "Hotels & Casinos": "bg-olive/10 text-olive",
  "Food Service": "bg-terracotta/10 text-terracotta",
  Culinary: "bg-terracotta/10 text-terracotta",
  "Beauty / Nail Tech": "bg-terracotta/10 text-terracotta",
}

export function JobBadges({ job }: { job: Job }) {
  return (
    <div className="flex flex-wrap gap-2">
      {job.cptEligible && (
        <Badge
          variant="outline"
          className="h-6 rounded-sm border-gold px-2.5 italic"
        >
          CPT-Eligible
        </Badge>
      )}
      <Badge
        className={cn("h-6 rounded-sm px-2.5", categoryTone[job.category])}
      >
        {job.category}
      </Badge>
      {job.type && (
        <Badge
          variant="outline"
          className="h-6 rounded-sm px-2.5 text-muted-foreground"
        >
          {job.type}
        </Badge>
      )}
      {job.entryLevel && (
        <Badge
          variant="outline"
          className="h-6 rounded-sm border-bronze px-2.5 text-bronze"
        >
          Entry-Level
        </Badge>
      )}
    </div>
  )
}
