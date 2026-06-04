"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import toast from "react-hot-toast"
import { DataTable, type DataTableColumn } from "@/components/shared/data-table"
import { TransferTimeline } from "@/components/orders/transfer-timeline"
import {
  getPendingTransfers,
  getSmartOrderHistory,
  updateTransferStatus,
} from "@/lib/smart-order-service"
import { useAuth } from "@/lib/hooks/useAuth"
import type {
  SmartOrderHistoryEntry,
  StockTransfer,
  TransferStatus,
  TransferTrigger,
} from "@/types"
import { cn } from "@/lib/utils"

const TRIGGER_BADGE: Record<
  TransferTrigger,
  { label: string; className: string }
> = {
  agent: { label: "🤖 Agent IA", className: "bg-purple-50 text-purple-700" },
  predict: { label: "🔮 Prédiction", className: "bg-blue-50 text-blue-700" },
  manual: { label: "👤 Manuel", className: "bg-gray-50 text-gray-600" },
}

const STATUS_LABEL: Record<TransferStatus, string> = {
  pending: "En attente",
  approved: "Approuvé",
  in_transit: "En transit",
  delivered: "Livré",
  cancelled: "Annulé",
}

const TYPE_LABEL: Record<string, string> = {
  auto_order: "Commande auto",
  auto_transfer: "Transfert",
  rebalance_stock: "Rééquilibrage",
}

export function SmartDecisionsHistory() {
  const [history, setHistory] = useState<SmartOrderHistoryEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    void getSmartOrderHistory(5).then((rows) => {
      setHistory(rows)
      setLoading(false)
    })
  }, [])

  if (loading) {
    return (
      <div className="h-24 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" />
    )
  }

  if (history.length === 0) return null

  return (
    <div className="rounded-xl bg-white p-5 ring-1 ring-gray-100 dark:bg-gray-900 dark:ring-gray-800">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-base font-semibold text-gray-900 dark:text-white">
          Dernières décisions de l&apos;Agent IA
        </h3>
        <Link
          href="/agent-log"
          className="text-sm font-medium text-emerald-600 hover:text-emerald-700"
        >
          Voir tout
        </Link>
      </div>
      <ul className="space-y-2">
        {history.map((h) => (
          <li
            key={h.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-50 px-3 py-2 text-sm dark:border-gray-800"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-purple-50 px-2 py-0.5 text-xs font-medium text-purple-700">
                {TYPE_LABEL[h.type] ?? h.type}
              </span>
              <span className="font-medium text-gray-900 dark:text-white">
                {h.productName ?? "—"}
              </span>
              <span className="text-gray-500">{h.warehouseName}</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-gray-500">
              {h.savingsXaf > 0 ? (
                <span className="text-emerald-600">
                  +{h.savingsXaf.toLocaleString("fr-FR")} XAF
                </span>
              ) : null}
              <span>
                {new Date(h.createdAt).toLocaleDateString("fr-FR")}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

interface TransfersTabProps {
  canManage: boolean
}

export function TransfersTab({ canManage }: TransfersTabProps) {
  const { user } = useAuth()
  const [transfers, setTransfers] = useState<StockTransfer[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<number | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    const rows = await getPendingTransfers()
    setTransfers(rows)
    setLoading(false)
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  async function changeStatus(id: number, status: TransferStatus) {
    setUpdating(id)
    const res = await updateTransferStatus(id, status, user?.id ?? null)
    setUpdating(null)
    if (res.success) {
      toast.success(res.message)
      void refresh()
    } else {
      toast.error(res.message)
    }
  }

  const columns: DataTableColumn<StockTransfer>[] = [
    {
      key: "from",
      header: "De",
      cell: (row) => row.fromWarehouseName ?? `#${row.fromWarehouseId}`,
    },
    {
      key: "to",
      header: "Vers",
      cell: (row) => row.toWarehouseName ?? `#${row.toWarehouseId}`,
    },
    {
      key: "product",
      header: "Produit",
      cell: (row) => row.productName ?? `#${row.productId}`,
    },
    { key: "qty", header: "Qté", cell: (row) => row.quantity },
    {
      key: "status",
      header: "Statut",
      cell: (row) => (
        <span className="text-xs font-medium">{STATUS_LABEL[row.status]}</span>
      ),
    },
    {
      key: "trigger",
      header: "Déclencheur",
      hideBelow: "md",
      cell: (row) => {
        const b = TRIGGER_BADGE[row.triggeredBy]
        return (
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[10px] font-medium",
              b.className
            )}
          >
            {b.label}
          </span>
        )
      },
    },
    {
      key: "date",
      header: "Date",
      hideBelow: "md",
      cell: (row) =>
        new Date(row.requestedAt).toLocaleDateString("fr-FR"),
    },
    {
      key: "actions",
      header: "Actions",
      cell: (row) =>
        canManage ? (
          <div className="flex flex-wrap gap-1">
            {row.status === "pending" ? (
              <button
                type="button"
                disabled={updating === row.id}
                onClick={(e) => {
                  e.stopPropagation()
                  void changeStatus(row.id, "approved")
                }}
                className="text-xs text-blue-600 hover:underline"
              >
                Approuver
              </button>
            ) : null}
            {row.status === "approved" || row.status === "in_transit" ? (
              <button
                type="button"
                disabled={updating === row.id}
                onClick={(e) => {
                  e.stopPropagation()
                  void changeStatus(row.id, "delivered")
                }}
                className="text-xs text-emerald-600 hover:underline"
              >
                Marquer livré
              </button>
            ) : null}
          </div>
        ) : (
          "—"
        ),
    },
  ]

  return (
    <div className="space-y-4">
      <DataTable
        title="Transferts inter-entrepôts"
        count={transfers.length}
        columns={columns}
        data={transfers}
        loading={loading}
        getRowKey={(row) => row.id}
        emptyMessage="Aucun transfert en cours."
        tableMinWidth="min-w-0 sm:min-w-[640px]"
      />
      {transfers.slice(0, 3).map((t) => (
        <TransferTimeline key={t.id} transfer={t} compact />
      ))}
    </div>
  )
}
