"use client"

import { useMemo, useSyncExternalStore } from "react"

const KEY = "job-directory:saved"
const listeners = new Set<() => void>()

// Used when the browser blocks localStorage. Lasts until the page reloads.
let fallback: string | null = null

function read() {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return fallback
  }
}

function write(ids: string[]) {
  fallback = JSON.stringify(ids)
  try {
    localStorage.setItem(KEY, fallback)
  } catch {}
  listeners.forEach((listener) => listener())
}

function parse(raw: string | null): string[] {
  try {
    const value: unknown = JSON.parse(raw ?? "[]")
    return Array.isArray(value)
      ? value.filter((id): id is string => typeof id === "string")
      : []
  } catch {
    return []
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  // Fires when another tab changes the list.
  window.addEventListener("storage", listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}

function toggleSaved(id: string) {
  const ids = parse(read())
  write(ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id])
}

/**
 * Saved job ids. The server and the first client render both see an empty
 * list, so the markup matches; React then swaps in the stored ids.
 */
export function useSavedJobs() {
  const raw = useSyncExternalStore(subscribe, read, () => null)
  const savedIds = useMemo(() => parse(raw), [raw])
  return { savedIds, toggleSaved }
}
