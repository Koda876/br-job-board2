"use client"

import { useEffect, useState } from "react"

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

/** Copies text and reports the result for two seconds. */
export function useCopy() {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle")

  useEffect(() => {
    if (status === "idle") return
    const timer = setTimeout(() => setStatus("idle"), 2000)
    return () => clearTimeout(timer)
  }, [status])

  async function copy(text: string) {
    setStatus((await copyText(text)) ? "copied" : "failed")
  }

  return { status, copy }
}
