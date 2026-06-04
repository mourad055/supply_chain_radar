"use client"

import { useTheme } from "@/lib/hooks/useTheme"
import { cn } from "@/lib/utils"

const LEGEND_ITEMS = [
  { label: "Nominal", color: "#10B981" },
  { label: "Warning", color: "#F59E0B" },
  { label: "Critique", color: "#EF4444" },
] as const

export function RadarLegend() {
  const { isDark } = useTheme()

  return (
    <div
      className={cn(
        "pointer-events-none absolute top-2 right-2 z-10 max-w-[9.5rem] rounded-lg border p-2 backdrop-blur-sm sm:top-4 sm:right-4 sm:max-w-none sm:rounded-xl sm:p-4",
        isDark
          ? "border-cyan-900/50 bg-[#0A1628]/80 text-white"
          : "border-gray-200 bg-white/90 text-gray-700"
      )}
    >
      <p className="text-xs font-semibold tracking-widest text-cyan-500">
        LÉGENDE
      </p>
      <ul className="mt-2 space-y-1 sm:mt-3 sm:space-y-2">
        {LEGEND_ITEMS.map((item) => (
          <li key={item.label} className="flex items-center gap-2 text-xs">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: item.color, boxShadow: `0 0 8px ${item.color}` }}
            />
            {item.label}
          </li>
        ))}
      </ul>
      <div
        className={cn(
          "my-3 h-px",
          isDark ? "bg-cyan-900/40" : "bg-gray-200"
        )}
      />
      <p className="hidden text-xs opacity-80 sm:block">4 entrepôts actifs</p>
      <p className="hidden text-xs opacity-60 sm:block">
        Mise à jour : temps réel
      </p>
      <div className="mt-2 flex items-center gap-2 text-xs text-cyan-500">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-500" />
        </span>
        Live
      </div>
    </div>
  )
}
