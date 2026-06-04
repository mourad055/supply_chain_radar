"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import {
  analyzeProduct,
  toPredictMovement,
  type PredictResult,
  type ProductData,
} from "@/lib/predict-service"
import {
  getMovementsSince,
  getProducts,
  getWarehouses,
} from "@/lib/queries"
import { cacheData, getCachedData, isOnline } from "@/lib/offline-cache"
import { USER_MSG, logError } from "@/lib/user-errors"
import type { Product, Warehouse } from "@/types"

const CACHE_KEY = "predictions_v4"

interface UsePredictServiceResult {
  predictions: PredictResult[]
  loading: boolean
  error: string | null
  getProductPrediction: (productId: number) => PredictResult | undefined
  refreshPredictions: () => Promise<void>
}

function buildPredictions(
  products: Product[],
  warehouses: Warehouse[],
  movementsByProduct: Map<number, ReturnType<typeof toPredictMovement>[]>
): PredictResult[] {
  const warehouseMap = new Map(warehouses.map((w) => [w.id, w]))

  return products.map((product) => {
    const warehouse = warehouseMap.get(product.warehouseId)
    const productData: ProductData = {
      id: product.id,
      name: product.name,
      quantity: product.quantity,
      threshold: product.threshold,
      unit: product.unit,
      movements: movementsByProduct.get(product.id) ?? [],
    }
    return analyzeProduct(
      productData,
      warehouse?.name ?? product.warehouseName ?? "Entrepôt",
      warehouse?.capacity ?? Math.max(product.quantity * 2, 100)
    )
  })
}

async function fetchPredictions(): Promise<PredictResult[]> {
  if (!isOnline()) {
    const cached = getCachedData<PredictResult[]>(CACHE_KEY)
    if (cached) return cached
    throw new Error(USER_MSG.offlinePredict)
  }

  const [products, warehouses, movements] = await Promise.all([
    getProducts(),
    getWarehouses(),
    getMovementsSince(90),
  ])

  const movementsByProduct = new Map<
    number,
    ReturnType<typeof toPredictMovement>[]
  >()
  for (const m of movements) {
    const list = movementsByProduct.get(m.productId) ?? []
    list.push(toPredictMovement(m))
    movementsByProduct.set(m.productId, list)
  }

  const results = buildPredictions(products, warehouses, movementsByProduct)
  cacheData(CACHE_KEY, results)
  cacheData("warehouses", warehouses)
  cacheData("products", products)
  return results
}

export function usePredictService(): UsePredictServiceResult {
  const [predictions, setPredictions] = useState<PredictResult[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const runFetch = useCallback(() => {
    return fetchPredictions()
      .then((results) => {
        setPredictions(results)
        setError(null)
      })
      .catch((err) => {
        const cached = getCachedData<PredictResult[]>(CACHE_KEY)
        if (cached) {
          setPredictions(cached)
          setError(USER_MSG.offlinePredict)
        } else {
          logError("usePredictService", err)
          setError(USER_MSG.predict)
        }
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    let cancelled = false
    fetchPredictions()
      .then((results) => {
        if (cancelled) return
        setPredictions(results)
        setError(null)
      })
      .catch((err) => {
        if (cancelled) return
        const cached = getCachedData<PredictResult[]>(CACHE_KEY)
        if (cached) {
          setPredictions(cached)
          setError(USER_MSG.offlinePredict)
        } else {
          logError("usePredictService", err)
          setError(USER_MSG.predict)
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const refreshPredictions = useCallback(async () => {
    setLoading(true)
    await runFetch()
  }, [runFetch])

  const predictionMap = useMemo(
    () => new Map(predictions.map((p) => [p.productId, p])),
    [predictions]
  )

  const getProductPrediction = useCallback(
    (productId: number) => predictionMap.get(productId),
    [predictionMap]
  )

  return {
    predictions,
    loading,
    error,
    getProductPrediction,
    refreshPredictions,
  }
}
