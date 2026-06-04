"use client"

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from "recharts"
import type { Warehouse } from "@/types"

const PIE_HEIGHT = 220

const STATUS_COLORS = {
  nominal: "#10B981",
  warning: "#F59E0B",
  critical: "#EF4444",
} as const

const STATUS_LABELS = {
  nominal: "Nominal",
  warning: "Attention",
  critical: "Critique",
} as const

interface WarehouseStatusChartProps {
  warehouses: Warehouse[]
  loading?: boolean
}

interface ChartTooltipProps {
  active?: boolean
  payload?: { name: string; value: number }[]
}

function CustomTooltip({ active, payload }: ChartTooltipProps) {
  if (!active || !payload?.length) return null
  const item = payload[0]
  return (
    <div className="rounded-lg border border-gray-100 bg-white px-3 py-2 text-sm shadow-lg dark:border-gray-800 dark:bg-gray-900">
      <p className="font-medium text-gray-900 dark:text-white">{item.name}</p>
      <p className="text-gray-500">{item.value} entrepôt(s)</p>
    </div>
  )
}

export function WarehouseStatusChart({
  warehouses,
  loading = false,
}: WarehouseStatusChartProps) {
  const counts = {
    nominal: warehouses.filter((w) => w.status === "nominal").length,
    warning: warehouses.filter((w) => w.status === "warning").length,
    critical: warehouses.filter((w) => w.status === "critical").length,
  }

  const pieData = (["nominal", "warning", "critical"] as const)
    .map((status) => ({
      name: STATUS_LABELS[status],
      value: counts[status],
      fill: STATUS_COLORS[status],
      status,
    }))
    .filter((d) => d.value > 0)

  const total = warehouses.length
  const chartSlices =
    pieData.length > 0
      ? pieData
      : [
          {
            name: "Entrepôts",
            value: total,
            fill: STATUS_COLORS.nominal,
            status: "nominal" as const,
          },
        ]

  if (loading) {
    return (
      <div className="flex h-[220px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
      </div>
    )
  }

  if (total === 0) {
    return (
      <p className="py-12 text-center text-sm text-gray-400">
        Aucun entrepôt à afficher.
      </p>
    )
  }

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-[220px] w-full min-w-0">
        <ResponsiveContainer width="100%" height={PIE_HEIGHT}>
          <PieChart>
            <Pie
              data={chartSlices}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={90}
              paddingAngle={pieData.length > 1 ? 2 : 0}
              dataKey="value"
            >
              {chartSlices.map((entry) => (
                <Cell key={entry.status} fill={entry.fill} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold text-gray-900 dark:text-white">
            {total}
          </span>
          <span className="text-xs text-gray-400">entrepôts</span>
        </div>
      </div>
      <ul className="mt-4 flex w-full flex-wrap justify-center gap-4">
        {(["nominal", "warning", "critical"] as const).map((status) => (
          <li
            key={status}
            className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400"
          >
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: STATUS_COLORS[status] }}
            />
            {STATUS_LABELS[status]} ({counts[status]})
          </li>
        ))}
      </ul>
    </div>
  )
}
