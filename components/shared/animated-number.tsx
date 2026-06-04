"use client"

import { useEffect, useState } from "react"
import { animate, useReducedMotion } from "framer-motion"

interface AnimatedNumberProps {
  value: number
  duration?: number
}

// Compteur animé (count-up) à l'arrivée de la donnée.
// Si prefers-reduced-motion : affiche directement la valeur finale.
export function AnimatedNumber({ value, duration = 1 }: AnimatedNumberProps) {
  const reduce = useReducedMotion()
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    // Si reduced-motion : pas d'animation, on rend `value` directement (plus bas).
    if (reduce) return
    const controls = animate(0, value, {
      duration,
      ease: "easeOut",
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    })
    return () => controls.stop()
  }, [value, duration, reduce])

  const shown = reduce ? value : display
  return <>{shown.toLocaleString("fr-FR")}</>
}
