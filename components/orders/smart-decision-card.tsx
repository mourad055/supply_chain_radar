"use client"

import { useEffect, useRef, useState } from "react"
import { motion } from "framer-motion"
import {
  ArrowLeftRight,
  Brain,
  Loader2,
  ShoppingCart,
} from "lucide-react"
import { fetchExecuteDecision } from "@/lib/smart-order-client"
import { TRANSFER_TRANSPORT_COST_XAF } from "@/lib/smart-order-service"
import type { SmartOrderDecision } from "@/types"
import { cn } from "@/lib/utils"

interface SmartDecisionCardProps {
  decision: SmartOrderDecision
  onExecute?: (result: { success: boolean; message: string }) => void
  onDismiss?: () => void
  compact?: boolean
  enableCountdown?: boolean
}

const COUNTDOWN_SEC = 30

export function SmartDecisionCard({
  decision,
  onExecute,
  onDismiss,
  compact = false,
  enableCountdown = true,
}: SmartDecisionCardProps) {
  const [loading, setLoading] = useState(false)
  const [countdown, setCountdown] = useState(
    decision.autoExecute && enableCountdown ? COUNTDOWN_SEC : 0
  )
  const [cancelled, setCancelled] = useState(false)
  const executedRef = useRef(false)

  const ringClass =
    decision.urgency === "critique"
      ? "ring-red-200 dark:ring-red-900/50"
      : "ring-amber-200 dark:ring-amber-900/50"

  const isTransfer = decision.type === "transfer"
  const showComparison =
    decision.transferAvailable && decision.type !== "none"

  async function handleExecute() {
    if (loading || decision.type === "none") return
    setLoading(true)
    try {
      const result = await fetchExecuteDecision(decision)
      onExecute?.(result)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!decision.autoExecute || cancelled || !enableCountdown) return
    if (countdown <= 0) {
      if (!executedRef.current) {
        executedRef.current = true
        void handleExecute()
      }
      return
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [countdown, decision.autoExecute, cancelled, enableCountdown])

  if (decision.type === "none") {
    return (
      <div className="rounded-xl bg-white p-4 text-sm text-gray-500 ring-1 ring-gray-100 dark:bg-gray-900 dark:ring-gray-800">
        {decision.reasoning}
      </div>
    )
  }

  const progress =
    decision.autoExecute && !cancelled
      ? ((COUNTDOWN_SEC - countdown) / COUNTDOWN_SEC) * 100
      : 0

  return (
    <div
      className={cn(
        "rounded-xl bg-white ring-1 dark:bg-gray-900",
        ringClass,
        compact ? "p-4" : "p-5"
      )}
    >
      {decision.autoExecute && enableCountdown && !cancelled ? (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-2 dark:border-red-900 dark:bg-red-950/30">
          <p className="text-xs font-medium text-red-700 dark:text-red-300">
            ⚡ Exécution automatique dans {countdown}s
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-red-100 dark:bg-red-900">
            <motion.div
              className="h-full rounded-full bg-red-500"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
          <button
            type="button"
            onClick={() => setCancelled(true)}
            className="mt-2 text-xs font-medium text-red-600 underline"
          >
            Annuler
          </button>
        </div>
      ) : null}

      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <span
            className={cn(
              "inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase",
              decision.urgency === "critique"
                ? "bg-red-100 text-red-700"
                : "bg-amber-100 text-amber-800"
            )}
          >
            {decision.urgency}
          </span>
          <h3 className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
            Décision IA — {decision.productName}
          </h3>
        </div>
        <ConfidenceRing score={decision.confidenceScore} />
      </div>

      {showComparison ? (
        <p className="mb-2 text-xs text-gray-500">
          🤖 L&apos;IA a analysé 2 options :
        </p>
      ) : null}

      <div
        className={cn(
          "grid gap-3",
          showComparison ? "sm:grid-cols-2" : "grid-cols-1"
        )}
      >
        {decision.transferAvailable ? (
          <div
            className={cn(
              "rounded-xl p-3",
              isTransfer
                ? "border-2 border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30"
                : "bg-gray-50 dark:bg-gray-800/50"
            )}
          >
            <div className="mb-2 flex items-center gap-2">
              <ArrowLeftRight
                className={cn(
                  "h-4 w-4",
                  isTransfer ? "text-emerald-600" : "text-gray-500"
                )}
              />
              <span className="text-xs font-semibold">Transfert interne</span>
              {isTransfer ? (
                <span className="rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-medium text-white">
                  RECOMMANDÉ
                </span>
              ) : null}
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              Depuis : {decision.fromWarehouseName ?? "—"}
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              Quantité : {decision.quantity} unités
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              Coût : {TRANSFER_TRANSPORT_COST_XAF.toLocaleString("fr-FR")} XAF
              (transport)
            </p>
          </div>
        ) : null}

        <div
          className={cn(
            "rounded-xl p-3",
            !isTransfer
              ? "border-2 border-blue-500 bg-blue-50/50 dark:bg-blue-950/20"
              : "bg-gray-50 dark:bg-gray-800/50"
          )}
        >
          <div className="mb-2 flex items-center gap-2">
            <ShoppingCart className="h-4 w-4 text-gray-500" />
            <span className="text-xs font-semibold">Fournisseur externe</span>
            {isTransfer && decision.savingsXAF > 0 ? (
              <span className="text-[10px] font-medium text-red-600">
                PLUS COÛTEUX
              </span>
            ) : null}
          </div>
          <p className="text-xs text-gray-600 dark:text-gray-400">
            Fournisseur : {decision.supplierName ?? "—"}
          </p>
          <p className="text-xs text-gray-600 dark:text-gray-400">
            Quantité : {decision.quantity} unités
          </p>
          <p className="text-xs text-gray-600 dark:text-gray-400">
            Coût :{" "}
            {(decision.supplierCostXAF ?? decision.estimatedCostXAF).toLocaleString(
              "fr-FR"
            )}{" "}
            XAF
          </p>
          {isTransfer && decision.savingsXAF > 0 ? (
            <p className="mt-1 text-xs font-medium text-red-600">
              Économie : {decision.savingsXAF.toLocaleString("fr-FR")} XAF
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-3 rounded-xl bg-blue-50 p-3 dark:bg-blue-950/30">
        <div className="flex items-center gap-2">
          <Brain className="h-4 w-4 text-blue-500" />
          <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
            Raisonnement IA
          </p>
        </div>
        <p className="mt-1 text-sm text-blue-700 dark:text-blue-300">
          {decision.reasoning}
        </p>
      </div>

      {!compact ? (
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void handleExecute()}
            disabled={loading}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-50",
              isTransfer ? "bg-emerald-600 hover:bg-emerald-700" : "bg-blue-600 hover:bg-blue-700"
            )}
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isTransfer ? (
              <ArrowLeftRight className="h-4 w-4" />
            ) : (
              <ShoppingCart className="h-4 w-4" />
            )}
            {isTransfer ? "Confirmer le transfert" : "Passer la commande"}
          </button>
          {onDismiss ? (
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-lg px-4 py-2 text-sm text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              Ignorer
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function ConfidenceRing({ score }: { score: number }) {
  const r = 18
  const c = 2 * Math.PI * r
  const offset = c - (score / 100) * c
  const color =
    score >= 70 ? "#059669" : score >= 40 ? "#d97706" : "#dc2626"

  return (
    <div className="relative flex size-12 shrink-0 items-center justify-center">
      <svg className="-rotate-90" width="48" height="48" aria-hidden>
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth="4"
        />
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute text-[10px] font-bold text-gray-700 dark:text-gray-200">
        {Math.round(score)}%
      </span>
    </div>
  )
}
