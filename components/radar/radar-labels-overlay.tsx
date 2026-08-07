"use client"

import type { WarehouseGeo } from "@/lib/radar/warehouses-geo"
import { cn } from "@/lib/utils"

/** Positions 2D calibrées sur la vue radar inclinée. */
const LABEL_LAYOUT: Record<number, { left: string; top: string }> = {
  1: { left: "72%", top: "54%" },
  2: { left: "52%", top: "42%" },
  3: { left: "58%", top: "28%" },
  4: { left: "26%", top: "36%" },
}

interface RadarLabelsOverlayProps {
  warehouses: WarehouseGeo[]
  selectedId: number | null
  onSelect: (id: number) => void
}

export function RadarLabelsOverlay({
  warehouses,
  selectedId,
  onSelect,
}: RadarLabelsOverlayProps) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      {warehouses.map((wh) => {
        const layout = LABEL_LAYOUT[wh.id]
        if (!layout) return null
        const selected = selectedId === wh.id
        return (
          <button
            key={wh.id}
            type="button"
            style={{ left: layout.left, top: layout.top }}
            className={cn(
              "pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2",
              "rounded-md px-2 py-0.5 font-mono text-[11px] transition-all",
              "border border-primary/35 bg-[#0c0a12]/85 text-violet-200 backdrop-blur-sm",
              "hover:border-primary/60 hover:text-violet-100",
              selected &&
                "scale-110 border-primary text-violet-50 shadow-[0_0_12px_rgba(139,92,246,0.45)]"
            )}
            onClick={() => onSelect(wh.id)}
          >
            ▲ {wh.city}
          </button>
        )
      })}
    </div>
  )
}
