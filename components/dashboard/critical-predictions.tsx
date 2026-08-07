"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { usePredictService } from "@/lib/hooks/usePredictService"
import { QuickOrderModal } from "@/components/orders/quick-order-modal"
import type { PredictResult } from "@/lib/predict-service"
import { cn } from "@/lib/utils"

export function CriticalPredictions() {
  const { predictions, loading } = usePredictService()
  const [orderTarget, setOrderTarget] = useState<PredictResult | null>(null)

  const critical = predictions.filter(
    (p) =>
      p.daysUntilStockout !== Infinity && p.daysUntilStockout <= 7
  )

  if (loading) {
    return (
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-40 animate-pulse rounded-xl bg-muted dark:bg-muted"
          />
        ))}
      </div>
    )
  }

  if (critical.length === 0) return null

  return (
    <section className="mb-6">
      <div className="mb-4 flex items-center gap-2">
        <h3 className="text-base font-semibold text-foreground sm:text-lg">
          Prédictions IA
        </h3>
        <span className="rounded-full bg-danger/10 px-2.5 py-0.5 text-xs font-medium text-danger dark:bg-danger/15 dark:text-danger">
          {critical.length} critique{critical.length > 1 ? "s" : ""}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
        {critical.map((p, index) => {
          const days =
            p.daysUntilStockout === Infinity ? "∞" : p.daysUntilStockout
          const fillPct = Math.min(100, p.fillRate)

          return (
            <motion.article
              key={p.productId}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
              className="rounded-xl bg-danger/10 p-4 ring-1 ring-danger/30 dark:bg-danger/10 dark:ring-danger/30"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-foreground">
                    {p.productName}
                  </p>
                  <p className="text-xs text-muted-foreground">{p.warehouseName}</p>
                </div>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-medium uppercase",
                    p.urgencyLevel === "critique"
                      ? "bg-danger text-primary-foreground"
                      : "bg-warning/15 text-warning"
                  )}
                >
                  {p.urgencyLevel}
                </span>
              </div>

              <p className="mt-3 text-2xl font-bold text-danger">
                Rupture dans {days} j
              </p>
              <p className="text-xs text-muted-foreground dark:text-muted-foreground">
                Consommation : {p.dailyConsumption} unités/jour
              </p>
              <p className="text-xs text-muted-foreground">
                Confiance : {p.confidenceScore}%
              </p>

              <div className="mt-3 h-2 overflow-hidden rounded-full bg-danger/15 dark:bg-danger/20">
                <motion.div
                  className="h-full rounded-full bg-danger"
                  initial={{ width: 0 }}
                  animate={{ width: `${fillPct}%` }}
                  transition={{ duration: 0.6 }}
                />
              </div>

              <button
                type="button"
                onClick={() => setOrderTarget(p)}
                className="mt-3 w-full rounded-lg bg-danger py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-danger/90"
              >
                Commander maintenant
              </button>
            </motion.article>
          )
        })}
      </div>

      {orderTarget ? (
        <QuickOrderModal
          open
          onOpenChange={(open) => !open && setOrderTarget(null)}
          productId={orderTarget.productId}
          productName={orderTarget.productName}
          warehouseName={orderTarget.warehouseName}
          suggestedQuantity={orderTarget.reorderQuantity}
          prediction={orderTarget}
        />
      ) : null}
    </section>
  )
}
