"use client"

import { useCallback, useSyncExternalStore } from "react"
import {
  DEFAULT_APP_PREFERENCES,
  loadAppPreferences,
  saveAppPreferences,
  subscribeAppPreferences,
  type AppPreferences,
} from "@/lib/app-preferences"

export function useAppPreferences() {
  const preferences = useSyncExternalStore(
    subscribeAppPreferences,
    loadAppPreferences,
    () => DEFAULT_APP_PREFERENCES
  )

  const updatePreferences = useCallback(
    (patch: Partial<AppPreferences>) => {
      const next = { ...loadAppPreferences(), ...patch }
      saveAppPreferences(next)
    },
    []
  )

  const resetPreferences = useCallback(() => {
    saveAppPreferences(DEFAULT_APP_PREFERENCES)
  }, [])

  return { preferences, updatePreferences, resetPreferences }
}
