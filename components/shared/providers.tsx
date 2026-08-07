"use client"

import { useSyncExternalStore } from "react"
import { MotionConfig } from "framer-motion"
import {
  loadAppPreferences,
  subscribeAppPreferences,
} from "@/lib/app-preferences"

function useReduceMotionPref(): boolean {
  return useSyncExternalStore(
    subscribeAppPreferences,
    () => loadAppPreferences().reduceMotion,
    () => false
  )
}

// Fournisseurs globaux côté client.
export function Providers({ children }: { children: React.ReactNode }) {
  const reduceMotion = useReduceMotionPref()
  return (
    <MotionConfig reducedMotion={reduceMotion ? "always" : "user"}>
      {children}
    </MotionConfig>
  )
}
