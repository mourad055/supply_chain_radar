"use client"

import { cn } from "@/lib/utils"

interface RadarLoadingShellProps {
  label?: string
  className?: string
  fading?: boolean
}

/** Overlay de chargement avec fondu de sortie. */
export function RadarLoadingShell({
  label = "Initialisation…",
  className,
  fading = false,
}: RadarLoadingShellProps) {
  return (
    <div
      className={cn(
        "absolute inset-0 z-20 flex flex-col items-center justify-center",
        "bg-[#0c0a12]/92 backdrop-blur-[2px] transition-opacity duration-500",
        fading ? "pointer-events-none opacity-0" : "opacity-100",
        className
      )}
      aria-hidden={fading}
    >
      <div className="relative h-36 w-36">
        <span className="absolute inset-0 rounded-full border border-primary/25" />
        <span className="absolute inset-4 rounded-full border border-primary/40" />
        <span
          className="absolute inset-0 origin-center animate-[radarSpin_2.5s_linear_infinite]"
          style={{
            background:
              "conic-gradient(from 0deg, transparent 0deg, rgba(139,92,246,0.55) 25deg, transparent 50deg)",
            borderRadius: "50%",
            maskImage: "radial-gradient(circle, black 20%, transparent 70%)",
            WebkitMaskImage:
              "radial-gradient(circle, black 20%, transparent 70%)",
          }}
        />
        <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary shadow-[0_0_10px_#8B5CF6]" />
      </div>
      {!fading ? (
        <p className="mt-5 text-sm font-medium text-primary/90">{label}</p>
      ) : null}
    </div>
  )
}
