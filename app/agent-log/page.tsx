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
    let cancelled = false
    getSmartOrderHistory(50)
      .then((rows) => {
        if (!cancelled) setHistory(rows)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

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
        <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs font-medium text-accent">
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
            row.executed ? "text-success" : "text-muted-foreground"
          )}
        >
          {row.executed ? "Exécuté" : "Suggéré"}
        </span>
      ),
    },
  ]

  return (
    <div className="scr-page">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Bot className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-xl font-bold text-foreground sm:text-2xl">
              Journal de l&apos;Agent IA
            </h1>
            <p className="text-sm text-muted-foreground">
              Statut :{" "}
              <span className="inline-flex items-center gap-1.5">
                {agentStatus === "running" ? (
                  <>
                    <span className="relative flex size-2">
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-75" />
                      <span className="relative size-2 rounded-full bg-success" />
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
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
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
            className="scr-kpi"
          >
            <p className="text-xs text-muted-foreground">{c.label}</p>
            <p className="mt-1 text-lg font-bold text-foreground">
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
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted"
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
        <div className="scr-panel border-accent/20 bg-accent/5 p-4 text-sm">
          <p className="font-semibold text-accent">Raisonnement complet</p>
          <p className="mt-2 text-foreground">
            {history.find((h) => h.id === expandedId)?.reasoning}
          </p>
          {history.find((h) => h.id === expandedId)?.transferId ? (
            <Link
              href="/manage/orders"
              className="mt-2 inline-block text-primary underline"
            >
              Voir les transferts →
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
