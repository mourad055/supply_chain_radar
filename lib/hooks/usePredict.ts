"use client"

import { useState } from "react"
import { USER_MSG, logError } from "@/lib/user-errors"
import type { PredictRequest, PredictResponse, ApiResult } from "@/types"

interface UsePredictReturn {
  predict: (request: PredictRequest) => Promise<void>
  loading: boolean
  error: string | null
  result: PredictResponse | null
}

// Hook d'appel à /api/predict (prédiction de rupture de stock).
export function usePredict(): UsePredictReturn {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<PredictResponse | null>(null)

  async function predict(request: PredictRequest): Promise<void> {
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const response = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      })

      const json = (await response.json()) as ApiResult<PredictResponse>

      if (!response.ok || !json.success || !json.data) {
        throw new Error(USER_MSG.predict)
      }

      setResult(json.data)
    } catch (err) {
      logError("usePredict", err)
      setError(USER_MSG.predict)
    } finally {
      setLoading(false)
    }
  }

  return { predict, loading, error, result }
}
