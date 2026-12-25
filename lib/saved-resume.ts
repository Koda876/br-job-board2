"use client"

import { useSyncExternalStore } from "react"

const KEY = "job-directory:resume"
const listeners = new Set<() => void>()

// The page reads this copy, so typing still works when the browser blocks
// localStorage or it is full. Undefined until the first read.
let current: string | undefined
let watching = false

function read() {
  if (current === undefined) {
    try {
      current = localStorage.getItem(KEY) ?? ""
    } catch {
      current = ""
    }
  }
  return current
}

function saveResume(text: string) {
  current = text
  try {
    if (text) localStorage.setItem(KEY, text)
    else localStorage.removeItem(KEY)
  } catch {}
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (!watching) {
    watching = true
    // Fires when another tab changes the resume.
    window.addEventListener("storage", (event) => {
      if (event.key !== KEY && event.key !== null) return
      current = undefined
      listeners.forEach((notify) => notify())
    })
  }
  return () => {
    listeners.delete(listener)
  }
}

/**
 * The visitor's resume, kept in this browser. The server and the first client
 * render both see an empty string, so the markup matches.
 */
export function useSavedResume() {
  const resume = useSyncExternalStore(subscribe, read, () => "")
  return { resume, saveResume }
}
