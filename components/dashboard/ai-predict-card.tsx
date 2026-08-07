"use client"

import { motion, AnimatePresence } from "framer-motion"
import { Sparkles, Loader2, PackagePlus, Clock } from "lucide-react"
import { StatusBadge, alertUrgencyVariant } from "@/components/shared/status-badge"
import { usePredict } from "@/lib/hooks/usePredict"
import type { Product } from "@/types"

interface AIPredictCardProps {
  product: Product
  warehouseName: string
}

const URGENCY_LABEL = {
  critique: "Critique",
  moyenne: "Moyenne",
  faible: "Faible",
} as const

export function AIPredictCard({ product, warehouseName }: AIPredictCardProps) {
  const { predict, loading, error, result } = usePredict()

  function handleAnalyze() {
    predict({
      productName: product.name,
      currentStock: product.quantity,
      threshold: product.threshold,
      warehouseName,
      unit: product.unit,
    })
  }

  return (
    <div className="rounded-xl bg-card p-4 ring-1 ring-border dark:bg-card dark:ring-border">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">
            {product.name}
          </p>
          <p className="truncate text-sm text-muted-foreground">
            {warehouseName} · {product.quantity} {product.unit} (seuil{" "}
            {product.threshold})
          </p>
        </div>
        <button
          type="button"
          onClick={handleAnalyze}
          disabled={loading}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-primary-foreground transition-colors duration-150 hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          {loading ? "Analyse…" : "Analyser avec IA"}
        </button>
      </div>

      {error ? (
        <div className="mt-3 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger ring-1 ring-danger/20">
          {error}
        </div>
      ) : null}

      <AnimatePresence>
        {result ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="mt-3 overflow-hidden"
          >
            <div className="rounded-lg bg-muted p-4 dark:bg-muted/50">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-medium text-foreground dark:text-muted-foreground">
                  Prédiction IA
                </span>
                <StatusBadge
                  variant={alertUrgencyVariant(result.urgence)}
                  label={URGENCY_LABEL[result.urgence]}
                />
              </div>
              <p className="text-sm text-foreground dark:text-muted-foreground">
                {result.analyse}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">{result.recommandation}</p>
              <div className="mt-4 flex flex-wrap gap-4 border-t border-border pt-3 text-sm dark:border-border">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <PackagePlus className="h-4 w-4 text-indigo-600" />
                  Réappro :{" "}
                  <span className="font-semibold text-foreground">
                    {result.quantiteRecommandee} {product.unit}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Clock className="h-4 w-4 text-warning" />
                  Délai :{" "}
                  <span className="font-semibold text-foreground">
                    {result.delaiEstime}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
