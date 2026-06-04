"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { Bot, Loader2 } from "lucide-react"
import { DataTable, type DataTableColumn } from "@/components/shared/data-table"
import { useAgent } from "@/lib/hooks/useAgent"
import { getSmartOrderHistory } from "@/lib/smart-order-service"
import type { SmartOrderHistoryEntry } from "@/types"
import { cn } from "@/lib/utils"

type FilterType = "all" | "auto_transfer" | "auto_order" | "rebalance_stock"

const TYPE_LABEL: Record<string, string> = {
  auto_order: "Commande auto",
  auto_transfer: "Transfert auto",
  rebalance_stock: "Rééquilibrage",
  escalate_alert: "Escalade",
  notify_manager: "Notification",
}

export default function AgentLogPage() {
  const { agentStatus, triggerAnalysis, lastAnalysis } = useAgent(5)
  const [history, setHistory] = useState<SmartOrderHistoryEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<FilterType>("all")
  const [expandedId, setExpandedId] = useState<number | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    const rows = await getSmartOrderHistory(50)
    setHistory(rows)
    setLoading(false)
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const filtered = useMemo(() => {
    if (filter === "all") return history
    return history.filter((h) => h.type === filter)
  }, [history, filter])

  const stats = useMemo(() => {
    const transfers = history.filter((h) => h.type === "auto_transfer").length
    const orders = history.filter((h) => h.type === "auto_order").length
    const savings = history.reduce((s, h) => s + h.savingsXaf, 0)
    return {
      total: history.length,
      transfers,
      orders,
      savings,
    }
  }, [history])

  const columns: DataTableColumn<SmartOrderHistoryEntry>[] = [
    {
      key: "date",
      header: "Date",
      cell: (row) =>
        new Date(row.createdAt).toLocaleString("fr-FR", {
          day: "2-digit",
          month: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        }),
    },
    {
      key: "type",
      header: "Type",
      cell: (row) => (
        <span className="rounded-full bg-purple-50 px-2 py-0.5 text-xs font-medium text-purple-700 dark:bg-purple-950 dark:text-purple-300">
          {TYPE_LABEL[row.type] ?? row.type}
        </span>
      ),
    },
    {
      key: "product",
      header: "Produit",
      hideBelow: "md",
      cell: (row) => row.productName ?? (row.productId ? `#${row.productId}` : "—"),
    },
    {
      key: "warehouse",
      header: "Entrepôt",
      hideBelow: "lg",
      cell: (row) => row.warehouseName ?? "—",
    },
    {
      key: "action",
      header: "Action",
      cell: (row) => (
        <span className="line-clamp-2 max-w-[200px]">{row.action}</span>
      ),
    },
    {
      key: "savings",
      header: "Économies",
      cell: (row) =>
        row.savingsXaf > 0
          ? `${row.savingsXaf.toLocaleString("fr-FR")} XAF`
          : "—",
    },
    {
      key: "confidence",
      header: "Confiance",
      hideBelow: "md",
      cell: (row) => `${Math.round(row.confidence)}%`,
    },
    {
      key: "status",
      header: "Statut",
      cell: (row) => (
        <span
          className={cn(
            "text-xs font-medium",
            row.executed ? "text-emerald-600" : "text-gray-500"
          )}
        >
          {row.executed ? "Exécuté" : "Suggéré"}
        </span>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Bot className="h-8 w-8 text-purple-600" />
          <div>
            <h1 className="text-xl font-bold sm:text-2xl dark:text-white">
              Journal de l&apos;Agent IA
            </h1>
            <p className="text-sm text-gray-500">
              Statut :{" "}
              <span className="inline-flex items-center gap-1.5">
                {agentStatus === "running" ? (
                  <>
                    <span className="relative flex size-2">
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative size-2 rounded-full bg-emerald-500" />
                    </span>
                    Actif
                  </>
                ) : agentStatus === "analyzing" ? (
                  "Analyse en cours…"
                ) : (
                  "En veille"
                )}
              </span>
              {lastAnalysis
                ? ` — dernière analyse ${lastAnalysis.toLocaleString("fr-FR")}`
                : null}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void triggerAnalysis().then(refresh)}
          className="inline-flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700"
        >
          <Loader2
            className={cn(
              "h-4 w-4",
              agentStatus === "analyzing" && "animate-spin"
            )}
          />
          Déclencher analyse
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Décisions totales", value: stats.total },
          { label: "Transferts exécutés", value: stats.transfers },
          { label: "Commandes auto", value: stats.orders },
          {
            label: "Économies totales",
            value: `${stats.savings.toLocaleString("fr-FR")} XAF`,
          },
        ].map((c) => (
          <div
            key={c.label}
            className="rounded-xl bg-white p-4 ring-1 ring-gray-100 dark:bg-gray-900 dark:ring-gray-800"
          >
            <p className="text-xs text-gray-500">{c.label}</p>
            <p className="mt-1 text-lg font-bold text-gray-900 dark:text-white">
              {c.value}
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["all", "Tous"],
            ["auto_transfer", "Transferts"],
            ["auto_order", "Commandes"],
            ["rebalance_stock", "Suggestions"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium",
              filter === value
                ? "bg-purple-600 text-white"
                : "text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <DataTable
        title="Timeline des décisions"
        count={filtered.length}
        columns={columns}
        data={filtered}
        loading={loading}
        onRowClick={(row) =>
          setExpandedId((id) => (id === row.id ? null : row.id))
        }
        getRowKey={(row) => row.id}
        emptyMessage="Aucune décision enregistrée."
      />

      {expandedId != null ? (
        <div className="rounded-xl bg-blue-50 p-4 text-sm text-blue-800 dark:bg-blue-950/40 dark:text-blue-200">
          <p className="font-semibold">Raisonnement complet</p>
          <p className="mt-2">
            {history.find((h) => h.id === expandedId)?.reasoning}
          </p>
          {history.find((h) => h.id === expandedId)?.transferId ? (
            <Link
              href="/orders"
              className="mt-2 inline-block text-emerald-600 underline"
            >
              Voir les transferts →
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
