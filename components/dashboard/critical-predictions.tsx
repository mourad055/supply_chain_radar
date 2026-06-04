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
            className="h-40 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800"
          />
        ))}
      </div>
    )
  }

  if (critical.length === 0) return null

  return (
    <section className="mb-6">
      <div className="mb-4 flex items-center gap-2">
        <h3 className="text-base font-semibold text-gray-900 sm:text-lg dark:text-white">
          Prédictions IA
        </h3>
        <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700 dark:bg-red-950 dark:text-red-400">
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
              className="rounded-xl bg-red-50 p-4 ring-1 ring-red-200 dark:bg-red-950/30 dark:ring-red-900"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">
                    {p.productName}
                  </p>
                  <p className="text-xs text-gray-500">{p.warehouseName}</p>
                </div>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-medium uppercase",
                    p.urgencyLevel === "critique"
                      ? "bg-red-600 text-white"
                      : "bg-amber-100 text-amber-800"
                  )}
                >
                  {p.urgencyLevel}
                </span>
              </div>

              <p className="mt-3 text-2xl font-bold text-red-600">
                Rupture dans {days} j
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Consommation : {p.dailyConsumption} unités/jour
              </p>
              <p className="text-xs text-gray-500">
                Confiance : {p.confidenceScore}%
              </p>

              <div className="mt-3 h-2 overflow-hidden rounded-full bg-red-100 dark:bg-red-900">
                <motion.div
                  className="h-full rounded-full bg-red-500"
                  initial={{ width: 0 }}
                  animate={{ width: `${fillPct}%` }}
                  transition={{ duration: 0.6 }}
                />
              </div>

              <button
                type="button"
                onClick={() => setOrderTarget(p)}
                className="mt-3 w-full rounded-lg bg-red-600 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700"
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
