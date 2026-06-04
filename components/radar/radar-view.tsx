"use client"

import { useEffect, useMemo, useState } from "react"
import dynamic from "next/dynamic"
import { RadarLegend } from "@/components/radar/radar-legend"
import { RadarPanelSkeleton } from "@/components/radar/radar-panel-skeleton"
import { WarehouseInfoCard } from "@/components/radar/warehouse-info-card"
import { WAREHOUSES_GEO } from "@/lib/radar/warehouses-geo"
import { useTheme } from "@/lib/hooks/useTheme"
import { RADAR_PANEL_MIN_HEIGHT } from "@/lib/radar/constants"
import { cn } from "@/lib/utils"

const RadarGlobe3D = dynamic(
  () =>
    import("@/components/radar/radar-globe-3d").then((m) => m.RadarGlobe3D),
  { ssr: false, loading: () => <RadarPanelSkeleton label="Radar 3D…" /> }
)

const CameroonMap = dynamic(
  () => import("@/components/radar/cameroon-map").then((m) => m.CameroonMap),
  { ssr: false, loading: () => <RadarPanelSkeleton label="Carte Cameroun…" /> }
)

export function RadarView() {
  const { isDark } = useTheme()
  const [selectedId, setSelectedId] = useState<number | null>(null)

  useEffect(() => {
    void import("@/components/radar/radar-globe-3d")
    void import("@/components/radar/cameroon-map")
  }, [])

  const selectedWarehouse = useMemo(
    () => WAREHOUSES_GEO.find((w) => w.id === selectedId) ?? null,
    [selectedId]
  )

  return (
    <div
      className={cn(
        "radar-page relative w-full min-h-[calc(100dvh-4rem)] overflow-x-clip pb-20 sm:pb-24 lg:pb-10",
        isDark ? "bg-gray-950 stars-bg" : "bg-gray-50"
      )}
    >
      <header className="px-3 pt-3 text-center sm:px-4 sm:pt-6">
        <p className="mb-1.5 text-[10px] font-semibold tracking-[0.25em] text-cyan-500 sm:mb-2 sm:text-xs sm:tracking-[0.4em]">
          SUPPLY CHAIN RADAR
        </p>
        <h1
          className={cn(
            "mb-2 text-2xl font-bold sm:text-4xl lg:text-5xl",
            isDark ? "text-white" : "text-gray-900"
          )}
        >
          Radar Global 3D
        </h1>
        <p
          className={cn(
            "mx-auto max-w-xl text-sm",
            isDark ? "text-gray-400" : "text-gray-500"
          )}
        >
          Supervision temps réel — cliquez sur un entrepôt pour synchroniser
          radar et carte.
        </p>
      </header>

      <div className="mx-auto mt-4 grid w-full max-w-[1600px] grid-cols-1 gap-4 px-3 sm:mt-5 sm:gap-5 sm:px-4 lg:grid-cols-2 lg:gap-6 lg:px-6">
        <div className={cn("relative min-w-0", RADAR_PANEL_MIN_HEIGHT)}>
          <RadarGlobe3D
            warehouses={WAREHOUSES_GEO}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
          <RadarLegend />
        </div>

        <div className={cn("relative min-w-0", RADAR_PANEL_MIN_HEIGHT)}>
          <CameroonMap
            warehouses={WAREHOUSES_GEO}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        </div>
      </div>

      <div className="mx-auto mt-4 w-full max-w-lg px-3 sm:px-4 lg:hidden">
        <WarehouseInfoCard warehouse={selectedWarehouse} />
      </div>

      <div className="pointer-events-none fixed bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] left-1/2 z-30 hidden w-full max-w-lg -translate-x-1/2 px-4 lg:block">
        <div className="pointer-events-auto">
          <WarehouseInfoCard warehouse={selectedWarehouse} />
        </div>
      </div>
    </div>
  )
}
