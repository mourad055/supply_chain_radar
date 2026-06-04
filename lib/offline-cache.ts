"use client"

import { useSyncExternalStore } from "react"

const PREFIX = "scr_cache_"

interface CacheEntry<T> {
  data: T
  timestamp: string
}

export function cacheData<T>(key: string, data: T): void {
  if (typeof window === "undefined") return
  const entry: CacheEntry<T> = {
    data,
    timestamp: new Date().toISOString(),
  }
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(entry))
  } catch {
    // quota dépassé — ignore
  }
}

export function getCachedData<T>(
  key: string,
  maxAgeMinutes = 30
): T | null {
  if (typeof window === "undefined") return null
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (!raw) return null
    const entry = JSON.parse(raw) as CacheEntry<T>
    const age = Date.now() - new Date(entry.timestamp).getTime()
    if (age > maxAgeMinutes * 60_000) return null
    return entry.data
  } catch {
    return null
  }
}

export function getCacheTimestamp(key: string): string | null {
  if (typeof window === "undefined") return null
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (!raw) return null
    const entry = JSON.parse(raw) as CacheEntry<unknown>
    return entry.timestamp
  } catch {
    return null
  }
}

export function isOnline(): boolean {
  if (typeof navigator === "undefined") return true
  return navigator.onLine
}

function subscribeOnline(callback: () => void): () => void {
  window.addEventListener("online", callback)
  window.addEventListener("offline", callback)
  return () => {
    window.removeEventListener("online", callback)
    window.removeEventListener("offline", callback)
  }
}

export function useOnlineStatus(): boolean {
  return useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true
  )
}
