import type { PredictResult } from "@/lib/predict-service"

export type ComparisonConfidence = "high" | "medium" | "low"

export interface PredictionComparison {
  algorithmic: number
  localML: number
  consensus: number
  confidence: ComparisonConfidence
  recommendation: string
}

export function comparePredictions(
  algorithmicResult: PredictResult,
  mlPrediction: number
): PredictionComparison {
  const algo =
    algorithmicResult.daysUntilStockout === Infinity
      ? 999
      : algorithmicResult.daysUntilStockout

  const ml = Math.max(0, Math.round(mlPrediction))
  const maxVal = Math.max(algo, ml, 1)
  const diffPct = (Math.abs(algo - ml) / maxVal) * 100

  let confidence: ComparisonConfidence
  let consensus: number

  if (diffPct <= 20) {
    confidence = "high"
    consensus = Math.round((algo + ml) / 2)
  } else {
    confidence = "medium"
    consensus = Math.min(algo, ml)
  }

  if (algo > 30 && ml > 30) {
    confidence = "high"
  }
  if (diffPct > 50) {
    confidence = "low"
    consensus = Math.min(algo, ml)
  }

  const recommendation =
    confidence === "high"
      ? `Consensus fiable : réapprovisionner sous ${consensus} jours. ${algorithmicResult.recommendation}`
      : confidence === "medium"
        ? `Écart modèle détecté — planifier sous ${consensus} jours (valeur prudente).`
        : `Prudence maximale : agir avant ${consensus} jours. Vérifier manuellement les mouvements récents.`

  return {
    algorithmic: algo,
    localML: ml,
    consensus,
    confidence,
    recommendation,
  }
}
