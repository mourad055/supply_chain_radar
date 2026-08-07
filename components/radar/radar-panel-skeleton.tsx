"use client"

import { RADAR_PANEL_HEIGHT } from "@/lib/radar/constants"
import { cn } from "@/lib/utils"

interface RadarPanelSkeletonProps {
  label?: string
  className?: string
}

/** Placeholder CSS léger — affiché instantanément pendant le chargement du chunk. */
export function RadarPanelSkeleton({
  label = "Chargement…",
  className,
}: RadarPanelSkeletonProps) {
  return (
    <div
      className={cn(
        "relative flex w-full flex-col items-center justify-center overflow-hidden rounded-2xl",
        "radar-stars-panel bg-[#0c0a12] ring-1 ring-primary/25",
        RADAR_PANEL_HEIGHT,
        className
      )}
    >
      <div className="relative h-40 w-40 opacity-90">
        <span className="absolute inset-0 rounded-full border border-primary/30" />
        <span className="absolute inset-5 rounded-full border border-primary/25" />
        <span className="absolute inset-10 rounded-full border border-primary/20" />
        <span
          className="absolute inset-0 origin-center animate-[radarSpin_2.5s_linear_infinite]"
          style={{
            background:
              "conic-gradient(from 0deg, transparent 0deg, rgba(139,92,246,0.5) 28deg, transparent 55deg)",
            borderRadius: "50%",
            maskImage: "radial-gradient(circle, black 18%, transparent 72%)",
            WebkitMaskImage:
              "radial-gradient(circle, black 18%, transparent 72%)",
          }}
        />
        <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary shadow-[0_0_12px_#8B5CF6]" />
      </div>
      <p className="mt-5 text-sm font-medium text-primary/80">{label}</p>
    </div>
  )
}
