"use client"

import { useCallback, useSyncExternalStore } from "react"

export type Theme = "light" | "dark"

interface UseThemeResult {
  theme: Theme
  toggleTheme: () => void
  isDark: boolean
  /** @deprecated Préférer `isDark` — conservé pour compatibilité */
  mounted: boolean
}

function subscribeClass(callback: () => void): () => void {
  const observer = new MutationObserver(callback)
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  })
  return () => observer.disconnect()
}

function getThemeSnapshot(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light"
}

const noopSubscribe = () => () => {}

// Thème clair par défaut ; persistance localStorage ; classe `dark` sur <html>.
export function useTheme(): UseThemeResult {
  const theme = useSyncExternalStore(
    subscribeClass,
    getThemeSnapshot,
    () => "light" as Theme
  )
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false)

  const toggleTheme = useCallback(() => {
    const root = document.documentElement
    const next: Theme = root.classList.contains("dark") ? "light" : "dark"
    root.classList.toggle("dark", next === "dark")
    try {
      localStorage.setItem("theme", next)
    } catch {
      /* ignore */
    }
  }, [])

  return {
    theme,
    toggleTheme,
    isDark: theme === "dark",
    mounted,
  }
}
