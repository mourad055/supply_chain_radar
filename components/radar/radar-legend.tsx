"use client"

import { useTheme } from "@/lib/hooks/useTheme"
import { cn } from "@/lib/utils"

const LEGEND_ITEMS = [
  { label: "Nominal", color: "#067647" },
  { label: "Warning", color: "#B54708" },
  { label: "Critique", color: "#B42318" },
] as const

export function RadarLegend() {
  const { isDark } = useTheme()

  return (
    <div
      className={cn(
        "pointer-events-none absolute top-2 right-2 z-10 max-w-[9.5rem] rounded-lg border p-2 backdrop-blur-sm sm:top-4 sm:right-4 sm:max-w-none sm:rounded-xl sm:p-4",
        isDark
          ? "border-primary/30 bg-[#0c0a12]/85 text-zinc-100"
          : "border-border bg-card/90 text-foreground shadow-[var(--shadow-card)]"
      )}
    >
      <p className="text-xs font-semibold tracking-widest text-primary">
        LÉGENDE
      </p>
      <ul className="mt-2 space-y-1 sm:mt-3 sm:space-y-2">
        {LEGEND_ITEMS.map((item) => (
          <li key={item.label} className="flex items-center gap-2 text-xs">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{
                backgroundColor: item.color,
                boxShadow: `0 0 8px ${item.color}`,
              }}
            />
            {item.label}
          </li>
        ))}
      </ul>
      <div className={cn("my-3 h-px", isDark ? "bg-primary/20" : "bg-border")} />
      <p className="hidden text-xs text-zinc-400 sm:block">4 entrepôts actifs</p>
      <p className="hidden text-xs text-zinc-500 sm:block">
        Mise à jour : temps réel
      </p>
      <div className="mt-2 flex items-center gap-2 text-xs text-primary">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
        </span>
        Live
      </div>
    </div>
  )
}
