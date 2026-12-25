"use client"

import { useState } from "react"
import { FileText, LoaderCircle } from "lucide-react"

import { readPdf } from "@/lib/read-pdf"
import { cn } from "@/lib/utils"

/** Fills the resume box from a PDF that is dropped here or picked. */
export function ResumePdf({
  fileName,
  onRead,
}: {
  /** The PDF the resume text came from, if any. */
  fileName: string | null
  onRead: (text: string, fileName: string) => void
}) {
  const [reading, setReading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function read(file: File | undefined) {
    if (!file || reading) return
    setError(null)
    setReading(true)
    const result = await readPdf(file)
    setReading(false)
    if ("error" in result) setError(result.error)
    else onRead(result.text, file.name)
  }

  const Icon = reading ? LoaderCircle : FileText

  return (
    <div className="pt-1 pb-3">
      <label
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={(event) => {
          // Moving over the text inside also counts as leaving.
          const to = event.relatedTarget
          if (to instanceof Node && event.currentTarget.contains(to)) return
          setDragging(false)
        }}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          read(event.dataTransfer.files[0])
        }}
        className={cn(
          "group relative flex min-h-16 cursor-pointer items-center gap-4 rounded-md border border-dashed border-input px-4 py-3 transition-colors hover:border-bronze has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
          dragging && "border-solid border-bronze bg-muted/50"
        )}
      >
        <input
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          onChange={(event) => {
            read(event.target.files?.[0])
            // Lets the same file be picked again.
            event.target.value = ""
          }}
        />
        <Icon
          aria-hidden
          strokeWidth={1.5}
          className={cn(
            "size-5 shrink-0 text-bronze",
            reading && "animate-spin motion-reduce:animate-none"
          )}
        />
        <span aria-live="polite" className="min-w-0 flex-1 leading-snug">
          {reading ? (
            "Reading PDF..."
          ) : fileName ? (
            <span className="block truncate">{fileName}</span>
          ) : (
            <>
              Drop your resume PDF here, or click to browse
              <span className="block pt-0.5 text-sm text-muted-foreground">
                PDF only, max 5MB
              </span>
            </>
          )}
        </span>
        {fileName && !reading && (
          <span className="shrink-0 text-muted-foreground transition-colors group-hover:text-bronze">
            Replace
          </span>
        )}
      </label>
      {error && (
        <p role="alert" className="pt-2 leading-relaxed text-terracotta">
          {error}
        </p>
      )}
    </div>
  )
}
