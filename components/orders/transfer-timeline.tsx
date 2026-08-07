"use client"

import { motion } from "framer-motion"
import { CheckCircle, Loader2, MapPin, Truck, XCircle } from "lucide-react"
import type { StockTransfer, TransferStatus } from "@/types"
import {
  getTransferTransitions,
  transferActionLabel,
} from "@/lib/transfer-transitions"
import { cn } from "@/lib/utils"
import {
  StatusBadge,
  transferStatusVariant,
} from "@/components/shared/status-badge"

const STEPS: { key: TransferStatus | "init"; label: string }[] = [
  { key: "init", label: "Initié" },
  { key: "approved", label: "Approuvé" },
  { key: "in_transit", label: "En transit" },
  { key: "delivered", label: "Livré" },
]

const STATUS_LABEL: Record<TransferStatus, string> = {
  pending: "En attente",
  approved: "Approuvé",
  in_transit: "En transit",
  delivered: "Livré",
  cancelled: "Annulé",
}

function stepIndex(status: TransferStatus): number {
  if (status === "pending") return 0
  if (status === "approved") return 1
  if (status === "in_transit") return 2
  if (status === "delivered") return 3
  return 0
}

interface TransferTimelineProps {
  transfer: StockTransfer
  compact?: boolean
  canManage?: boolean
  updating?: boolean
  onStatusChange?: (status: TransferStatus) => void
}

export function TransferTimeline({
  transfer,
  compact = false,
  canManage = false,
  updating = false,
  onStatusChange,
}: TransferTimelineProps) {
  const current = stepIndex(transfer.status)
  const flags = getTransferTransitions(transfer.status)
  const cancelled = transfer.status === "cancelled"

  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-muted/40 p-4",
        compact && "p-3"
      )}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-medium text-foreground">
          {transfer.productName ?? `Produit #${transfer.productId}`} —{" "}
          {transfer.quantity} unités
        </span>
        <div className="flex items-center gap-2">
          <StatusBadge
            variant={transferStatusVariant(transfer.status)}
            label={STATUS_LABEL[transfer.status]}
            compact
          />
          <span className="text-xs text-muted-foreground">
            {new Date(transfer.requestedAt).toLocaleDateString("fr-FR")}
          </span>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">
          {transfer.fromWarehouseName}
        </span>
        <span className="text-primary">→</span>
        <span className="font-medium text-foreground">
          {transfer.toWarehouseName}
        </span>
      </div>

      {!cancelled ? (
        <div className="flex items-center justify-between gap-1">
          {STEPS.map((step, i) => {
            const done = i < current || transfer.status === "delivered"
            const active =
              i === current ||
              (transfer.status === "delivered" && i === 3)

            return (
              <div key={step.key} className="flex flex-1 flex-col items-center">
                <motion.div
                  animate={
                    active && !done
                      ? { scale: [1, 1.08, 1] }
                      : done
                        ? { scale: [1, 1.1, 1] }
                        : { scale: 1 }
                  }
                  transition={{
                    duration: 1.2,
                    repeat: active && !done ? Infinity : 0,
                  }}
                  className={cn(
                    "flex size-8 items-center justify-center rounded-full",
                    done
                      ? "bg-success/15 text-success"
                      : active
                        ? "bg-warning/15 text-warning"
                        : "bg-muted text-muted-foreground"
                  )}
                >
                  {done ? (
                    <CheckCircle className="h-4 w-4" />
                  ) : active && i === 2 ? (
                    <Truck className="h-4 w-4" />
                  ) : (
                    <MapPin className="h-4 w-4" />
                  )}
                </motion.div>
                <p
                  className={cn(
                    "mt-1 text-center text-[10px]",
                    done || active
                      ? "font-medium text-foreground"
                      : "text-muted-foreground"
                  )}
                >
                  {step.label}
                </p>
              </div>
            )
          })}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Transfert annulé.</p>
      )}

      {canManage && onStatusChange && !cancelled && transfer.status !== "delivered" ? (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
          {flags.next ? (
            <button
              type="button"
              disabled={updating}
              onClick={() => onStatusChange(flags.next!)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:opacity-50"
            >
              {updating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : null}
              {transferActionLabel(flags.next)}
            </button>
          ) : null}
          {flags.canCancel ? (
            <button
              type="button"
              disabled={updating}
              onClick={() => onStatusChange("cancelled")}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-danger hover:bg-danger/10 disabled:opacity-50"
            >
              <XCircle className="h-3.5 w-3.5" />
              Annuler
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
