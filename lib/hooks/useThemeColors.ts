"use client"

import { useEffect, useState } from "react"

// Résout les valeurs hex des design tokens CSS pour les passer à Recharts
// (qui ne sait pas lire var(--…) dans ses attributs SVG).
// Se met à jour automatiquement quand la classe `dark` change sur <html>.
export function useThemeColors<K extends string>(
  vars: Record<K, string>
): Record<K, string> {
  const read = (): Record<K, string> => {
    if (typeof window === "undefined") {
      return Object.fromEntries(
        Object.keys(vars).map((k) => [k, "#000000"])
      ) as Record<K, string>
    }
    const styles = getComputedStyle(document.documentElement)
    return Object.fromEntries(
      (Object.entries(vars) as [K, string][]).map(([key, cssVar]) => [
        key,
        styles.getPropertyValue(cssVar).trim() || "#000000",
      ])
    ) as Record<K, string>
  }

  // Valeur initiale calculée à l'init (lazy) — pas de setState synchrone
  // dans l'effet. L'effet ne fait que s'abonner aux changements de thème.
  const [colors, setColors] = useState<Record<K, string>>(read)

  useEffect(() => {
    const observer = new MutationObserver(() => setColors(read()))
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    })
    return () => observer.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return colors
}
