/** Préférences applicatives (localStorage, par navigateur). */

export interface AppPreferences {
  /** Toasts pour notifications temps réel */
  notifyToasts: boolean
  /** Réduire les animations (accessibilité) */
  reduceMotion: boolean
  /** Densité des tableaux */
  compactTables: boolean
  /** Confirmation avant actions critiques (commandes, transferts) */
  confirmActions: boolean
}

export const DEFAULT_APP_PREFERENCES: AppPreferences = {
  notifyToasts: true,
  reduceMotion: false,
  compactTables: false,
  confirmActions: true,
}

const STORAGE_KEY = "scr-app-preferences"

export function loadAppPreferences(): AppPreferences {
  if (typeof window === "undefined") return DEFAULT_APP_PREFERENCES
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_APP_PREFERENCES
    const parsed = JSON.parse(raw) as Partial<AppPreferences>
    return { ...DEFAULT_APP_PREFERENCES, ...parsed }
  } catch {
    return DEFAULT_APP_PREFERENCES
  }
}

export function saveAppPreferences(prefs: AppPreferences): void {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
    window.dispatchEvent(new CustomEvent("scr-preferences-change"))
  } catch {
    /* ignore */
  }
}

export function subscribeAppPreferences(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {}
  const handler = () => callback()
  window.addEventListener("scr-preferences-change", handler)
  window.addEventListener("storage", handler)
  return () => {
    window.removeEventListener("scr-preferences-change", handler)
    window.removeEventListener("storage", handler)
  }
}
