"use client"

import { motion } from "framer-motion"
import { CheckCircle, MapPin, Truck } from "lucide-react"
import type { StockTransfer, TransferStatus } from "@/types"
import { cn } from "@/lib/utils"

const STEPS: { key: TransferStatus | "init"; label: string }[] = [
  { key: "init", label: "Initié" },
  { key: "approved", label: "Approuvé" },
  { key: "in_transit", label: "En transit" },
  { key: "delivered", label: "Livré" },
]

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
}

export function TransferTimeline({ transfer, compact = false }: TransferTimelineProps) {
  const current = stepIndex(transfer.status)

  return (
    <div
      className={cn(
        "rounded-xl border border-gray-100 bg-gray-50/80 p-4 dark:border-gray-800 dark:bg-gray-800/40",
        compact && "p-3"
      )}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-medium text-gray-900 dark:text-white">
          {transfer.productName ?? `Produit #${transfer.productId}`} —{" "}
          {transfer.quantity} unités
        </span>
        <span className="text-xs text-gray-500">
          {new Date(transfer.requestedAt).toLocaleDateString("fr-FR")}
        </span>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
        <span className="font-medium">{transfer.fromWarehouseName}</span>
        <span className="text-emerald-500">→→→</span>
        <span className="font-medium">{transfer.toWarehouseName}</span>
      </div>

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
                    ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-950"
                    : active
                      ? "bg-amber-100 text-amber-600 dark:bg-amber-950"
                      : "bg-gray-200 text-gray-400 dark:bg-gray-700"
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
                    ? "font-medium text-gray-700 dark:text-gray-300"
                    : "text-gray-400"
                )}
              >
                {step.label}
              </p>
              {i < STEPS.length - 1 ? (
                <div
                  className={cn(
                    "absolute hidden h-0.5 w-full sm:block",
                    done ? "bg-emerald-400" : "bg-gray-200"
                  )}
                  aria-hidden
                />
              ) : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}
