"use client"

import { useSyncExternalStore } from "react"

function subscribeMedia(query: string, callback: () => void): () => void {
  const mq = window.matchMedia(query)
  mq.addEventListener("change", callback)
  return () => mq.removeEventListener("change", callback)
}

function getMediaSnapshot(query: string): boolean {
  return window.matchMedia(query).matches
}

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (callback) => subscribeMedia(query, callback),
    () => getMediaSnapshot(query),
    () => false
  )
}
