"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import toast from "react-hot-toast"
import { MasterDetail } from "@/components/shared/master-detail"
import {
  StatusBadge,
  transferStatusVariant,
} from "@/components/shared/status-badge"
import { TransferTimeline } from "@/components/orders/transfer-timeline"
import {
  getPendingTransfers,
  getSmartOrderHistory,
  updateTransferStatus,
} from "@/lib/smart-order-service"
import { getTransferTransitions } from "@/lib/transfer-transitions"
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
  agent: {
    label: "Agent IA",
    className: "bg-accent/15 text-accent",
  },
  predict: {
    label: "Prédiction",
    className: "bg-primary/15 text-primary",
  },
  manual: {
    label: "Manuel",
    className: "bg-muted text-muted-foreground",
  },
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
      <div className="h-24 animate-pulse rounded-xl bg-muted" />
    )
  }

  if (history.length === 0) return null

  return (
    <div className="rounded-xl bg-card p-5 ring-1 ring-border">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-base font-semibold text-foreground">
          Dernières décisions de l&apos;Agent IA
        </h3>
        <Link
          href="/agent-log"
          className="text-sm font-medium text-primary hover:underline"
        >
          Voir tout
        </Link>
      </div>
      <ul className="space-y-2">
        {history.map((h) => (
          <li
            key={h.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs font-medium text-accent">
                {TYPE_LABEL[h.type] ?? h.type}
              </span>
              <span className="font-medium text-foreground">
                {h.productName ?? "—"}
              </span>
              <span className="text-muted-foreground">{h.warehouseName}</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              {h.savingsXaf > 0 ? (
                <span className="text-success">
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
  const [selectedId, setSelectedId] = useState<number | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const rows = await getPendingTransfers()
      setTransfers(rows)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    getPendingTransfers()
      .then((rows) => {
        if (!cancelled) setTransfers(rows)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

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

  return (
    <MasterDetail
      items={transfers}
      getId={(t) => t.id}
      selectedId={selectedId}
      onSelect={(t) => setSelectedId(t.id)}
      loading={loading}
      emptyTitle="Aucun transfert en cours"
      emptyDescription="Les transferts intelligents et manuels apparaîtront ici."
      masterHeader={
        <p className="text-sm font-semibold text-foreground">
          Transferts ({transfers.length})
        </p>
      }
      renderItem={(row) => {
        const trigger = TRIGGER_BADGE[row.triggeredBy]
        return (
          <div className="space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-medium text-foreground">
                {row.productName ?? `#${row.productId}`}
              </p>
              <StatusBadge
                variant={transferStatusVariant(row.status)}
                label={STATUS_LABEL[row.status]}
                compact
              />
            </div>
            <p className="text-xs text-muted-foreground">
              {row.fromWarehouseName} → {row.toWarehouseName}
            </p>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-medium",
                  trigger.className
                )}
              >
                {trigger.label}
              </span>
              <span className="text-[10px] text-muted-foreground">
                {row.quantity} u. ·{" "}
                {new Date(row.requestedAt).toLocaleDateString("fr-FR")}
              </span>
            </div>
            {canManage && getTransferTransitions(row.status).next ? (
              <p className="text-[10px] font-medium text-primary">
                Action disponible
              </p>
            ) : null}
          </div>
        )
      }}
      renderDetail={(row) => (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {row.productName ?? `Produit #${row.productId}`}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {row.quantity} unités · {STATUS_LABEL[row.status]}
            </p>
            {row.aiReasoning ? (
              <p className="mt-3 rounded-lg bg-accent/10 px-3 py-2 text-sm text-foreground">
                {row.aiReasoning}
              </p>
            ) : null}
          </div>
          <TransferTimeline
            transfer={row}
            canManage={canManage}
            updating={updating === row.id}
            onStatusChange={(status) => void changeStatus(row.id, status)}
          />
        </div>
      )}
    />
  )
}
