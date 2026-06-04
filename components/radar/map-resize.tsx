"use client"

import { useEffect } from "react"
import { useMap } from "react-leaflet"

/** Corrige la carte Leaflet coupée après montage, animation layout ou redimensionnement. */
export function MapResize() {
  const map = useMap()

  useEffect(() => {
    const invalidate = () => map.invalidateSize({ animate: false, pan: false })

    invalidate()
    const raf = requestAnimationFrame(invalidate)

    const delays = [50, 150, 350, 700].map((ms) =>
      window.setTimeout(invalidate, ms)
    )

    const parent = map.getContainer().parentElement
    const observer =
      parent &&
      new ResizeObserver(() => {
        requestAnimationFrame(invalidate)
      })

    if (parent && observer) observer.observe(parent)

    window.addEventListener("load", invalidate)

    return () => {
      cancelAnimationFrame(raf)
      delays.forEach(window.clearTimeout)
      observer?.disconnect()
      window.removeEventListener("load", invalidate)
    }
  }, [map])

  return null
}
