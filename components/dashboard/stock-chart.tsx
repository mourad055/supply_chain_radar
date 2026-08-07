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
import { useThemeColors } from "@/lib/hooks/useThemeColors"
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

function EvolutionTooltip({
  active,
  payload,
  label,
  success,
  danger,
}: ChartTooltipProps & { success: string; danger: string }) {
  if (!active || !payload?.length) return null
  const stock = payload.find((p) => p.dataKey === "stockLevel")?.value
  const ins = payload.find((p) => p.dataKey === "totalIn")?.value
  const outs = payload.find((p) => p.dataKey === "totalOut")?.value

  return (
    <div className="rounded-xl border border-border bg-card px-3 py-2 text-sm shadow-[var(--shadow-card)]">
      <p className="font-medium text-foreground">{label}</p>
      <p className="text-muted-foreground">
        Stock estimé : <span className="font-semibold text-foreground">{stock ?? 0}</span>
      </p>
      <p style={{ color: success }}>Entrées : +{ins ?? 0}</p>
      <p style={{ color: danger }}>Sorties : -{outs ?? 0}</p>
    </div>
  )
}

function ChartBody({
  data,
  hidden,
  onToggleSeries,
  colors,
}: {
  data: StockEvolutionPoint[]
  hidden: Set<string>
  onToggleSeries: (key: string) => void
  colors: Record<"primary" | "success" | "danger" | "border" | "muted", string>
}) {
  const maxStock = Math.max(...data.map((d) => d.stockLevel), 1)
  const hasActivity = data.some((d) => d.totalIn > 0 || d.totalOut > 0)

  return (
    <>
      {!hasActivity ? (
        <p className="mb-2 text-center text-xs text-muted-foreground">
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
                <stop offset="0%" stopColor={colors.primary} stopOpacity={0.25} />
                <stop offset="100%" stopColor={colors.primary} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke={colors.border}
              vertical={false}
            />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: colors.muted }}
              axisLine={false}
              tickLine={false}
              minTickGap={24}
            />
            <YAxis
              tick={{ fontSize: 11, fill: colors.muted }}
              axisLine={false}
              tickLine={false}
              domain={[0, Math.ceil(maxStock * 1.1)]}
              allowDecimals={false}
            />
            <Tooltip
              content={
                <EvolutionTooltip
                  success={colors.success}
                  danger={colors.danger}
                />
              }
            />
            <Legend
              onClick={(e) => onToggleSeries(String(e.dataKey ?? ""))}
              wrapperStyle={{ fontSize: 12, cursor: "pointer" }}
            />
            {!hidden.has("stockLevel") ? (
              <Area
                type="monotone"
                dataKey="stockLevel"
                name="Stock estimé"
                stroke={colors.primary}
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
                stroke={colors.success}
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
                stroke={colors.danger}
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
  const colors = useThemeColors({
    primary: "--primary",
    success: "--success",
    danger: "--danger",
    border: "--border",
    muted: "--muted-foreground",
  })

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
        <div className="flex gap-1 rounded-lg bg-muted p-1">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => setPeriod(p.key)}
              className={cn(
                "rounded-md px-3 py-1 text-xs font-medium transition-colors",
                period === p.key
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {p.key}
            </button>
          ))}
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
          {loading && data.length > 0 ? (
            <span className="text-muted-foreground">Mise à jour…</span>
          ) : (
            <>
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-success" />
              </span>
              Temps réel
            </>
          )}
        </span>
      </div>

      {showInitialLoader ? (
        <div className="flex h-[280px] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      ) : error ? (
        <p className="py-8 text-center text-sm text-danger">{error}</p>
      ) : data.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          Aucune donnée de stock pour cette période.
        </p>
      ) : (
        <ChartBody
          data={data}
          hidden={hidden}
          onToggleSeries={toggleSeries}
          colors={colors}
        />
      )}
    </div>
  )
}
