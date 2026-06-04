"use client"

import { useEffect, useState } from "react"
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts"
import { supabase } from "@/lib/supabase"
import { useStockEvolution } from "@/lib/hooks/useSupabase"
import type { StockEvolutionPoint } from "@/types"
import { cn } from "@/lib/utils"

const PERIODS = [
  { key: "7j", days: 7 },
  { key: "30j", days: 30 },
  { key: "90j", days: 90 },
] as const

type PeriodKey = (typeof PERIODS)[number]["key"]

const CHART_HEIGHT = 280

interface StockChartProps {
  warehouseId?: number
  className?: string
}

interface ChartTooltipProps {
  active?: boolean
  payload?: { dataKey?: string; value?: number }[]
  label?: string
}

function EvolutionTooltip({ active, payload, label }: ChartTooltipProps) {
  if (!active || !payload?.length) return null
  const stock = payload.find((p) => p.dataKey === "stockLevel")?.value
  const ins = payload.find((p) => p.dataKey === "totalIn")?.value
  const outs = payload.find((p) => p.dataKey === "totalOut")?.value

  return (
    <div className="rounded-xl border border-gray-100 bg-white px-3 py-2 text-sm shadow-lg dark:border-gray-800 dark:bg-gray-800">
      <p className="font-medium text-gray-900 dark:text-white">{label}</p>
      <p className="text-gray-600 dark:text-gray-300">
        Stock estimé : <span className="font-semibold">{stock ?? 0}</span>
      </p>
      <p className="text-emerald-600">Entrées : +{ins ?? 0}</p>
      <p className="text-red-500">Sorties : -{outs ?? 0}</p>
    </div>
  )
}

function ChartBody({
  data,
  hidden,
  onToggleSeries,
}: {
  data: StockEvolutionPoint[]
  hidden: Set<string>
  onToggleSeries: (key: string) => void
}) {
  const maxStock = Math.max(...data.map((d) => d.stockLevel), 1)
  const hasActivity = data.some((d) => d.totalIn > 0 || d.totalOut > 0)

  return (
    <>
      {!hasActivity ? (
        <p className="mb-2 text-center text-xs text-gray-400">
          Peu de mouvements sur la période — courbe alignée sur le stock actuel en
          base.
        </p>
      ) : null}
      <div className="h-[280px] w-full min-w-0">
        <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
          <ComposedChart
            data={data}
            margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id="stockLevelFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(5,150,105,0.2)" />
                <stop offset="100%" stopColor="rgba(5,150,105,0)" />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#F3F4F6"
              vertical={false}
            />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: "#9CA3AF" }}
              axisLine={false}
              tickLine={false}
              minTickGap={24}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "#9CA3AF" }}
              axisLine={false}
              tickLine={false}
              domain={[0, Math.ceil(maxStock * 1.1)]}
              allowDecimals={false}
            />
            <Tooltip content={<EvolutionTooltip />} />
            <Legend
              onClick={(e) => onToggleSeries(String(e.dataKey ?? ""))}
              wrapperStyle={{ fontSize: 12, cursor: "pointer" }}
            />
            {!hidden.has("stockLevel") ? (
              <Area
                type="monotone"
                dataKey="stockLevel"
                name="Stock estimé"
                stroke="#059669"
                strokeWidth={2}
                fill="url(#stockLevelFill)"
                dot={false}
              />
            ) : null}
            {!hidden.has("totalIn") ? (
              <Line
                type="monotone"
                dataKey="totalIn"
                name="Entrées"
                stroke="#10b981"
                strokeWidth={1.5}
                strokeDasharray="4 4"
                dot={false}
              />
            ) : null}
            {!hidden.has("totalOut") ? (
              <Line
                type="monotone"
                dataKey="totalOut"
                name="Sorties"
                stroke="#ef4444"
                strokeWidth={1.5}
                strokeDasharray="4 4"
                dot={false}
              />
            ) : null}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </>
  )
}

export function StockChart({ warehouseId, className }: StockChartProps) {
  const [period, setPeriod] = useState<PeriodKey>("30j")
  const [hidden, setHidden] = useState<Set<string>>(new Set())
  const days = PERIODS.find((p) => p.key === period)?.days ?? 30

  const { data, loading, error, refresh } = useStockEvolution(days, warehouseId)

  useEffect(() => {
    const channel = supabase
      .channel(`stock_movements_${warehouseId ?? "all"}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "stock_movements" },
        () => refresh()
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [warehouseId, refresh])

  function toggleSeries(key: string) {
    setHidden((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const showInitialLoader = loading && data.length === 0

  return (
    <div className={className}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1 rounded-lg bg-gray-100 p-1 dark:bg-gray-800">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => setPeriod(p.key)}
              className={cn(
                "rounded-md px-3 py-1 text-xs font-medium transition-colors",
                period === p.key
                  ? "bg-emerald-600 text-white"
                  : "text-gray-500 hover:text-gray-700"
              )}
            >
              {p.key}
            </button>
          ))}
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600">
          {loading && data.length > 0 ? (
            <span className="text-gray-400">Mise à jour…</span>
          ) : (
            <>
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>
              Temps réel
            </>
          )}
        </span>
      </div>

      {showInitialLoader ? (
        <div className="flex h-[280px] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
        </div>
      ) : error ? (
        <p className="py-8 text-center text-sm text-red-500">{error}</p>
      ) : data.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-400">
          Aucune donnée de stock pour cette période.
        </p>
      ) : (
        <ChartBody
          data={data}
          hidden={hidden}
          onToggleSeries={toggleSeries}
        />
      )}
    </div>
  )
}
