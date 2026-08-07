"use client"

import { useCallback, useEffect, useRef, useState } from "react"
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
      ? "ring-danger/30"
      : "ring-warning/30"

  const isTransfer = decision.type === "transfer"
  const showComparison =
    decision.transferAvailable && decision.type !== "none"

  const handleExecute = useCallback(async () => {
    if (loading || decision.type === "none") return
    setLoading(true)
    try {
      const result = await fetchExecuteDecision(decision)
      onExecute?.(result)
    } finally {
      setLoading(false)
    }
  }, [decision, loading, onExecute])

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
  }, [countdown, decision.autoExecute, cancelled, enableCountdown, handleExecute])

  if (decision.type === "none") {
    return (
      <div className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground shadow-[var(--shadow-card)]">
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
        "rounded-xl border border-border bg-card ring-1 shadow-[var(--shadow-card)]",
        ringClass,
        compact ? "p-4" : "p-5"
      )}
    >
      {decision.autoExecute && enableCountdown && !cancelled ? (
        <div className="mb-4 rounded-lg border border-danger/30 bg-danger/10 p-2">
          <p className="text-xs font-medium text-danger">
            Exécution automatique dans {countdown}s
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-danger/20">
            <motion.div
              className="h-full rounded-full bg-danger"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
          <button
            type="button"
            onClick={() => setCancelled(true)}
            className="mt-2 text-xs font-medium text-danger underline"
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
                ? "bg-danger/15 text-danger"
                : "bg-warning/15 text-warning"
            )}
          >
            {decision.urgency}
          </span>
          <h3 className="mt-1 text-sm font-semibold text-foreground">
            Décision IA — {decision.productName}
          </h3>
        </div>
        <ConfidenceRing score={decision.confidenceScore} />
      </div>

      {showComparison ? (
        <p className="mb-2 text-xs text-muted-foreground">
          L&apos;IA a analysé 2 options :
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
                ? "border-2 border-success bg-success/10"
                : "border border-border bg-muted"
            )}
          >
            <div className="mb-2 flex items-center gap-2">
              <ArrowLeftRight
                className={cn(
                  "h-4 w-4",
                  isTransfer ? "text-success" : "text-muted-foreground"
                )}
              />
              <span className="text-xs font-semibold text-foreground">
                Transfert interne
              </span>
              {isTransfer ? (
                <span className="rounded-full bg-success px-1.5 py-0.5 text-[10px] font-medium text-background">
                  RECOMMANDÉ
                </span>
              ) : null}
            </div>
            <p className="text-xs text-muted-foreground">
              Depuis : {decision.fromWarehouseName ?? "—"}
            </p>
            <p className="text-xs text-muted-foreground">
              Quantité : {decision.quantity} unités
            </p>
            <p className="text-xs text-muted-foreground">
              Coût : {TRANSFER_TRANSPORT_COST_XAF.toLocaleString("fr-FR")} XAF
              (transport)
            </p>
          </div>
        ) : null}

        <div
          className={cn(
            "rounded-xl p-3",
            !isTransfer
              ? "border-2 border-primary bg-primary/10"
              : "border border-border bg-muted"
          )}
        >
          <div className="mb-2 flex items-center gap-2">
            <ShoppingCart
              className={cn(
                "h-4 w-4",
                !isTransfer ? "text-primary" : "text-muted-foreground"
              )}
            />
            <span className="text-xs font-semibold text-foreground">
              Fournisseur externe
            </span>
            {isTransfer && decision.savingsXAF > 0 ? (
              <span className="text-[10px] font-medium text-danger">
                PLUS COÛTEUX
              </span>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">
            Fournisseur : {decision.supplierName ?? "—"}
          </p>
          <p className="text-xs text-muted-foreground">
            Quantité : {decision.quantity} unités
          </p>
          <p className="text-xs text-muted-foreground">
            Coût :{" "}
            {(
              decision.supplierCostXAF ?? decision.estimatedCostXAF
            ).toLocaleString("fr-FR")}{" "}
            XAF
          </p>
          {isTransfer && decision.savingsXAF > 0 ? (
            <p className="mt-1 text-xs font-medium text-danger">
              Économie : {decision.savingsXAF.toLocaleString("fr-FR")} XAF
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-accent/20 bg-accent/5 p-3">
        <div className="flex items-center gap-2">
          <Brain className="h-4 w-4 text-accent" />
          <p className="text-xs font-semibold text-accent">Raisonnement IA</p>
        </div>
        <p className="mt-1 text-sm text-foreground">{decision.reasoning}</p>
      </div>

      {!compact ? (
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void handleExecute()}
            disabled={loading}
            className={cn(
              "scr-btn scr-btn--primary disabled:opacity-50",
              isTransfer && "bg-success hover:bg-success/90"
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
              className="scr-btn scr-btn--ghost"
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
    score >= 70 ? "var(--success)" : score >= 40 ? "var(--warning)" : "var(--danger)"

  return (
    <div className="relative flex size-12 shrink-0 items-center justify-center">
      <svg className="-rotate-90" width="48" height="48" aria-hidden>
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke="var(--border)"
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
      <span className="absolute text-[10px] font-bold text-foreground">
        {Math.round(score)}%
      </span>
    </div>
  )
}
