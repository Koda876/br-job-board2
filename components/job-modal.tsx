"use client"

import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Dialog } from "@base-ui/react/dialog"
import { Check, Link as LinkIcon, MapPin, X } from "lucide-react"

import { JobBadges } from "@/components/job-badges"
import { SaveButton } from "@/components/save-button"
import { Button, buttonVariants } from "@/components/ui/button"
import { formatPay, formatPosted, jobs, type Job } from "@/data/jobs"
import { cn } from "@/lib/utils"

// The URL decides which job is open, so share links and the browser's
// Back button work without extra state.

export function openJob(id: string) {
  const url = new URL(window.location.href)
  url.searchParams.set("job", id)
  window.history.pushState({ openedFromBoard: true }, "", url)
}

function closeJob() {
  const url = new URL(window.location.href)
  if (!url.searchParams.has("job")) return

  if (window.history.state?.openedFromBoard) {
    window.history.back()
  } else {
    // Arrived on a share link: there is no board behind this entry.
    url.searchParams.delete("job")
    window.history.replaceState(null, "", url)
  }
}

/** Reads the query string, so render it inside <Suspense>. */
export function JobModal() {
  const id = useSearchParams().get("job")
  const job = jobs.find((j) => j.id === id)
  const popupRef = useRef<HTMLDivElement>(null)

  // Keeps the last job on screen while the modal fades out.
  const [shown, setShown] = useState(job)
  if (job && job !== shown) setShown(job)

  return (
    <Dialog.Root
      open={job !== undefined}
      onOpenChange={(open) => {
        if (!open) closeJob()
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-foreground/45 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
        <Dialog.Viewport className="fixed inset-0 z-50 flex overflow-y-auto p-4 sm:p-8">
          <Dialog.Popup
            ref={popupRef}
            initialFocus={popupRef}
            className="m-auto w-full max-w-2xl rounded-md border bg-card p-6 text-card-foreground transition-opacity duration-200 outline-none data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none sm:p-10"
          >
            {shown && <JobDetails key={shown.id} job={shown} />}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function JobDetails({ job }: { job: Job }) {
  return (
    <>
      <div className="-mt-2 -mr-2.5 flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          {formatPosted(job.postedAt)}
        </p>
        <div className="flex">
          <SaveButton job={job} />
          <Dialog.Close
            aria-label="Close"
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "size-10 rounded-md p-0 text-muted-foreground hover:bg-transparent hover:text-bronze"
            )}
          >
            <X aria-hidden strokeWidth={1.5} className="size-5" />
          </Dialog.Close>
        </div>
      </div>

      <Dialog.Title className="pt-4 font-heading text-4xl lining-nums leading-[1.05] font-semibold text-balance sm:text-5xl">
        {job.title}
      </Dialog.Title>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-4">
        <span>{job.company}</span>
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <MapPin aria-hidden strokeWidth={1.5} className="size-4 shrink-0" />
          {job.location}
        </span>
      </div>

      <Dialog.Description className="max-w-[65ch] pt-7 pb-5 leading-relaxed">
        {job.description}
      </Dialog.Description>
      <h3 className="pb-2 font-medium">Requirements</h3>
      {job.requirements.length > 0 ? (
        <ul className="max-w-[65ch] list-disc space-y-1.5 pb-5 pl-5 leading-relaxed marker:text-bronze">
          {job.requirements.map((requirement) => (
            <li key={requirement}>{requirement}</li>
          ))}
        </ul>
      ) : (
        <p className="pb-5 leading-relaxed">
          Select Apply Now to read them in the full ad.
        </p>
      )}
      {job.skills.length > 0 && (
        <p className="pb-6 text-muted-foreground">
          Skills: {job.skills.join(", ")}
        </p>
      )}
      <JobBadges job={job} />

      <div className="mt-8 flex flex-col gap-5 border-t pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-lg leading-snug">{formatPay(job.pay)}</p>
        <div className="flex gap-3">
          <CopyLinkButton job={job} />
          <a
            href={job.applyUrl}
            target="_blank"
            rel="noreferrer"
            className={cn(
              buttonVariants(),
              "h-11 flex-1 rounded-md px-6 hover:bg-bronze"
            )}
          >
            Apply Now
          </a>
        </div>
      </div>
    </>
  )
}

/** Older route, for browsers and plain http pages without the Clipboard API. */
function copyWithEvent(text: string) {
  function onCopy(event: ClipboardEvent) {
    event.clipboardData?.setData("text/plain", text)
    event.preventDefault()
  }
  document.addEventListener("copy", onCopy)
  const copied = document.execCommand("copy")
  document.removeEventListener("copy", onCopy)
  return copied
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return copyWithEvent(text)
  }
}

const copyLabel = {
  idle: "Copy Link",
  copied: "Copied!",
  failed: "Couldn't copy",
}

function CopyLinkButton({ job }: { job: Job }) {
  const [status, setStatus] = useState<keyof typeof copyLabel>("idle")

  useEffect(() => {
    if (status === "idle") return
    const timer = setTimeout(() => setStatus("idle"), 2000)
    return () => clearTimeout(timer)
  }, [status])

  async function copy() {
    const url = new URL(window.location.pathname, window.location.origin)
    url.searchParams.set("job", job.id)
    setStatus((await copyText(url.href)) ? "copied" : "failed")
  }

  const Icon = status === "copied" ? Check : LinkIcon

  return (
    <Button
      variant="outline"
      onClick={copy}
      className="h-11 min-w-36 flex-1 rounded-md border-input bg-transparent px-5 hover:border-bronze hover:bg-transparent"
    >
      <Icon aria-hidden strokeWidth={1.5} />
      <span aria-live="polite">{copyLabel[status]}</span>
    </Button>
  )
}
