"use client"

import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import { Calculator, Brain, Shield, Loader2 } from "lucide-react"
import type { PredictResult } from "@/lib/predict-service"
import { comparePredictions } from "@/lib/ml/prediction-comparator"
import {
  predictLocalDays,
  type LocalPredictInput,
} from "@/lib/ml/local-model"
import type { Movement } from "@/lib/predict-service"
import { AI_MODULES } from "@/lib/ai-labels"
import { cn } from "@/lib/utils"

interface PredictionComparisonProps {
  prediction: PredictResult
  currentStock: number
  threshold: number
  capacity: number
  movements: Movement[]
}

export function PredictionComparison({
  prediction,
  currentStock,
  threshold,
  capacity,
  movements,
}: PredictionComparisonProps) {
  const [loading, setLoading] = useState(true)
  const [mlDays, setMlDays] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    const input: LocalPredictInput = {
      currentStock,
      threshold,
      capacity,
      movements,
    }
    predictLocalDays(input)
      .then(({ days }) => {
        if (!cancelled) setMlDays(days)
      })
      .catch(() => {
        if (!cancelled) setMlDays(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [currentStock, threshold, capacity, movements])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
        <span className="ml-2 text-sm text-muted-foreground">
          Calcul {AI_MODULES.local.title}…
        </span>
      </div>
    )
  }

  const ml = mlDays ?? prediction.daysUntilStockout
  const comparison = comparePredictions(prediction, ml)

  const confWidth =
    comparison.confidence === "high"
      ? 90
      : comparison.confidence === "medium"
        ? 65
        : 40

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl bg-card p-4 ring-1 ring-border dark:bg-card dark:ring-border sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-foreground">
          Comparaison des prédictions
        </h3>
        <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary dark:bg-primary/15 dark:text-primary">
          {AI_MODULES.local.short} + {AI_MODULES.cloud.short}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-accent/10 p-4 dark:bg-accent/10">
          <Calculator className="h-5 w-5 text-accent" />
          <p className="mt-2 text-xs font-medium text-accent">Modèle algorithmique</p>
          <p className="text-2xl font-bold text-foreground">
            {comparison.algorithmic === 999 ? "∞" : comparison.algorithmic} jours
          </p>
          <span className="text-xs text-accent">Règles métier</span>
        </div>

        <div className="rounded-xl bg-primary/5 p-4 dark:bg-primary/10">
          <Brain className="h-5 w-5 text-primary" />
          <p className="mt-2 text-xs font-medium text-primary">
            {AI_MODULES.local.title}
          </p>
          <p className="text-2xl font-bold text-foreground">
            {comparison.localML} jours
          </p>
          <div className="flex flex-wrap gap-2">
            <span className="text-xs text-primary">Calcul embarqué</span>
            <span className="text-xs text-muted-foreground">🔒 Hors-ligne</span>
          </div>
        </div>
      </div>

      <div className="mt-3 rounded-xl bg-primary/10 p-4 dark:bg-primary/15/30">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-primary" />
          <p className="text-sm font-semibold text-foreground">
            Consensus : {comparison.consensus} jours
          </p>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-border dark:bg-muted">
          <div
            className={cn(
              "h-full rounded-full transition-all",
              comparison.confidence === "high"
                ? "bg-success"
                : comparison.confidence === "medium"
                  ? "bg-warning"
                  : "bg-danger"
            )}
            style={{ width: `${confWidth}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Confiance {comparison.confidence} — Données traitées localement dans le
          navigateur
        </p>
        <p className="mt-2 text-sm text-muted-foreground dark:text-muted-foreground">
          {comparison.recommendation}
        </p>
      </div>
    </motion.section>
  )
}
