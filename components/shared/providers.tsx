"use client"

import { MotionConfig } from "framer-motion"

// Fournisseurs globaux côté client.
// `reducedMotion="user"` : Framer Motion respecte automatiquement
// prefers-reduced-motion (désactive transforms/animations si demandé).
export function Providers({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}
