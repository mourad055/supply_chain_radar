"use client"

import { useCallback, useSyncExternalStore } from "react"

export type Theme = "light" | "dark"

interface UseThemeResult {
  theme: Theme
  toggleTheme: () => void
  setTheme: (theme: Theme) => void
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

  const applyTheme = useCallback((next: Theme) => {
    const root = document.documentElement
    root.classList.toggle("dark", next === "dark")
    try {
      localStorage.setItem("theme", next)
    } catch {
      /* ignore */
    }
  }, [])

  const toggleTheme = useCallback(() => {
    const root = document.documentElement
    const next: Theme = root.classList.contains("dark") ? "light" : "dark"
    applyTheme(next)
  }, [applyTheme])

  const setTheme = useCallback(
    (next: Theme) => {
      applyTheme(next)
    },
    [applyTheme]
  )

  return {
    theme,
    toggleTheme,
    setTheme,
    isDark: theme === "dark",
    mounted,
  }
}
