"use client"

import { useState } from "react"
import Link from "next/link"
import { Loader2, Sparkles } from "lucide-react"
import toast from "react-hot-toast"
import { SmartDecisionCard } from "@/components/orders/smart-decision-card"
import { StatusBadge, alertUrgencyVariant } from "@/components/shared/status-badge"
import { fetchSmartDecision } from "@/lib/smart-order-client"
import { useAlerts, useProducts } from "@/lib/hooks/useSupabase"
import type { Alert, Product, SmartOrderDecision } from "@/types"
import { cn } from "@/lib/utils"

type PanelMode = "alertes" | "decisions"

interface PendingDecision {
  alertId: number
  decision: SmartOrderDecision
}

export function SmartAlertsPanel() {
  const { data: alerts } = useAlerts()
  const { data: products } = useProducts()
  const [mode, setMode] = useState<PanelMode>("alertes")
  const [loadingId, setLoadingId] = useState<number | null>(null)
  const [inlineResults, setInlineResults] = useState<
    Record<number, SmartOrderDecision>
  >({})
  const [pendingDecisions, setPendingDecisions] = useState<PendingDecision[]>(
    []
  )

  const criticalAlerts = alerts.filter(
    (a) => !a.resolved && a.urgency === "critique"
  )

  const productMap = new Map(products.map((p) => [p.id, p]))

  async function runQuickDecision(alert: Alert) {
    setLoadingId(alert.id)
    try {
      const decision = await fetchSmartDecision(
        alert.productId,
        alert.warehouseId
      )
      if (!decision) {
        toast.error("Analyse indisponible.")
        return
      }
      setInlineResults((prev) => ({ ...prev, [alert.id]: decision }))
      if (
        !decision.autoExecute &&
        (decision.type === "transfer" || decision.type === "supplier_order")
      ) {
        setPendingDecisions((prev) => {
          const filtered = prev.filter((p) => p.alertId !== alert.id)
          return [...filtered, { alertId: alert.id, decision }]
        })
        setMode("decisions")
      }
    } finally {
      setLoadingId(null)
    }
  }

  function dismissPending(alertId: number) {
    setPendingDecisions((prev) => prev.filter((p) => p.alertId !== alertId))
  }

  return (
    <section className="rounded-xl bg-white p-4 ring-1 ring-gray-100 dark:bg-gray-900 dark:ring-gray-800 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-emerald-600" />
          <h3 className="text-base font-semibold text-gray-900 dark:text-white">
            Alertes intelligentes
          </h3>
          <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
            {criticalAlerts.length}
          </span>
        </div>
        <div className="flex rounded-lg bg-gray-100 p-1 dark:bg-gray-800">
          {(["alertes", "decisions"] as PanelMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={cn(
                "rounded-md px-3 py-1 text-xs font-medium capitalize",
                mode === m
                  ? "bg-white text-gray-900 shadow-sm dark:bg-gray-900 dark:text-white"
                  : "text-gray-500"
              )}
            >
              {m === "alertes" ? "Alertes" : "Décisions IA"}
            </button>
          ))}
        </div>
      </div>

      {mode === "alertes" ? (
        <div className="space-y-4">
          {criticalAlerts.length === 0 ? (
            <p className="text-sm text-gray-400">
              Aucune alerte critique pour le moment.
            </p>
          ) : (
            criticalAlerts.slice(0, 5).map((alert) => {
              const product = productMap.get(alert.productId) as
                | Product
                | undefined
              return (
                <div
                  key={alert.id}
                  className="rounded-xl border border-gray-100 p-4 dark:border-gray-800"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <StatusBadge variant={alertUrgencyVariant(alert.urgency)} />
                      <p className="mt-2 text-sm font-medium text-gray-900 dark:text-white">
                        {product?.name ?? `Produit #${alert.productId}`}
                      </p>
                      <p className="text-xs text-gray-500">{alert.message}</p>
                    </div>
                    <button
                      type="button"
                      disabled={loadingId === alert.id}
                      onClick={() => void runQuickDecision(alert)}
                      className="inline-flex items-center gap-1 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-purple-700 disabled:opacity-50"
                    >
                      {loadingId === alert.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : null}
                      🤖 Décision IA rapide
                    </button>
                  </div>
                  {inlineResults[alert.id] ? (
                    <div className="mt-3">
                      <SmartDecisionCard
                        decision={inlineResults[alert.id]}
                        compact
                        enableCountdown={false}
                        onExecute={(r) => {
                          if (r.success) toast.success(r.message)
                          else toast.error(r.message)
                        }}
                      />
                    </div>
                  ) : null}
                </div>
              )
            })
          )}
          <Link
            href="/alerts"
            className="text-sm font-medium text-emerald-600 hover:text-emerald-700"
          >
            Voir toutes les alertes →
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {pendingDecisions.length === 0 ? (
            <p className="text-sm text-gray-400">
              Lancez une analyse depuis une alerte critique pour voir les
              décisions en attente.
            </p>
          ) : (
            pendingDecisions.map(({ alertId, decision }) => (
              <SmartDecisionCard
                key={alertId}
                decision={decision}
                onDismiss={() => dismissPending(alertId)}
                onExecute={(r) => {
                  if (r.success) {
                    toast.success(r.message)
                    dismissPending(alertId)
                  } else toast.error(r.message)
                }}
              />
            ))
          )}
        </div>
      )}
    </section>
  )
}
