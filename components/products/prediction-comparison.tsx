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
        <Loader2 className="h-6 w-6 animate-spin text-purple-600" />
        <span className="ml-2 text-sm text-gray-500">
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
      className="rounded-xl bg-white p-4 ring-1 ring-gray-100 dark:bg-gray-900 dark:ring-gray-800 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-gray-900 dark:text-white">
          Comparaison des prédictions
        </h3>
        <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-medium text-purple-700 dark:bg-purple-950 dark:text-purple-300">
          {AI_MODULES.local.short} + {AI_MODULES.cloud.short}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-blue-50 p-4 dark:bg-blue-950/30">
          <Calculator className="h-5 w-5 text-blue-600" />
          <p className="mt-2 text-xs font-medium text-blue-700">Modèle algorithmique</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {comparison.algorithmic === 999 ? "∞" : comparison.algorithmic} jours
          </p>
          <span className="text-xs text-blue-500">Règles métier</span>
        </div>

        <div className="rounded-xl bg-purple-50 p-4 dark:bg-purple-950/30">
          <Brain className="h-5 w-5 text-purple-600" />
          <p className="mt-2 text-xs font-medium text-purple-700">
            {AI_MODULES.local.title}
          </p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {comparison.localML} jours
          </p>
          <div className="flex flex-wrap gap-2">
            <span className="text-xs text-purple-500">Calcul embarqué</span>
            <span className="text-xs text-gray-400">🔒 Hors-ligne</span>
          </div>
        </div>
      </div>

      <div className="mt-3 rounded-xl bg-emerald-50 p-4 dark:bg-emerald-950/30">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-emerald-600" />
          <p className="text-sm font-semibold text-gray-900 dark:text-white">
            Consensus : {comparison.consensus} jours
          </p>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
          <div
            className={cn(
              "h-full rounded-full transition-all",
              comparison.confidence === "high"
                ? "bg-emerald-500"
                : comparison.confidence === "medium"
                  ? "bg-amber-500"
                  : "bg-red-500"
            )}
            style={{ width: `${confWidth}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-gray-500">
          Confiance {comparison.confidence} — Données traitées localement dans le
          navigateur
        </p>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
          {comparison.recommendation}
        </p>
      </div>
    </motion.section>
  )
}
