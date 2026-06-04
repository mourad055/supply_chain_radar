"use client"

import { useCallback, useEffect, useState } from "react"
import { USER_MSG, logError } from "@/lib/user-errors"
import {
  getWarehouses,
  getProducts,
  getActiveAlerts,
  getKPIs,
  getStockHistory,
  getStockEvolution,
  getStockEvolutionByWarehouse,
  getUsers,
  getRecentMovements,
  getWarehouseById,
  getProductsByWarehouse,
  getWarehouseStats,
  getMovementsByWarehouse,
} from "@/lib/queries"
import type {
  Warehouse,
  Product,
  Alert,
  KPI,
  StockHistoryPoint,
  StockEvolutionPoint,
  StockMovement,
  UserProfile,
  WarehouseStats,
} from "@/types"

interface AsyncState<T> {
  data: T
  loading: boolean
  error: string | null
}

// Hook générique : exécute un fetcher et expose { data, loading, error }.
// Les setState ne sont appelés que dans les callbacks asynchrones afin de
// respecter la règle react-hooks/set-state-in-effect.
function useAsyncData<T>(
  fetcher: () => Promise<T>,
  initialData: T
): AsyncState<T> {
  const [data, setData] = useState<T>(initialData)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    fetcher()
      .then((result) => {
        if (cancelled) return
        setData(result)
        setError(null)
      })
      .catch((err) => {
        if (cancelled) return
        logError("useAsyncData", err)
        setError(USER_MSG.load)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [fetcher])

  return { data, loading, error }
}

export function useWarehouses(): AsyncState<Warehouse[]> {
  return useAsyncData<Warehouse[]>(getWarehouses, [])
}

export function useProducts(): AsyncState<Product[]> {
  return useAsyncData<Product[]>(getProducts, [])
}

export function useAlerts(): AsyncState<Alert[]> {
  return useAsyncData<Alert[]>(getActiveAlerts, [])
}

export function useKPIs(): AsyncState<KPI | null> {
  return useAsyncData<KPI | null>(getKPIs, null)
}

export function useStockHistory(): AsyncState<StockHistoryPoint[]> {
  return useAsyncData<StockHistoryPoint[]>(getStockHistory, [])
}

export function useUsers(): AsyncState<UserProfile[]> {
  return useAsyncData<UserProfile[]>(getUsers, [])
}

export function useRecentMovements(): AsyncState<StockMovement[]> {
  const fetcher = useCallback(() => getRecentMovements(5), [])
  return useAsyncData<StockMovement[]>(fetcher, [])
}

export function useStockEvolution(
  days: number,
  warehouseId?: number
): AsyncState<StockEvolutionPoint[]> & { refresh: () => void } {
  const [tick, setTick] = useState(0)
  const fetcher = useCallback(() => {
    void tick
    return warehouseId != null
      ? getStockEvolutionByWarehouse(warehouseId, days)
      : getStockEvolution(days)
  }, [days, warehouseId, tick])

  const state = useAsyncData<StockEvolutionPoint[]>(fetcher, [])
  const refresh = useCallback(() => setTick((t) => t + 1), [])

  return { ...state, refresh }
}

interface WarehouseDetail {
  warehouse: Warehouse | null
  stats: WarehouseStats | null
  products: Product[]
  movements: StockMovement[]
}

interface WarehouseDetailState extends AsyncState<WarehouseDetail> {
  refresh: () => void
}

// Détail complet d'un entrepôt, avec rafraîchissement manuel (après mouvement).
export function useWarehouseDetail(id: number): WarehouseDetailState {
  const [data, setData] = useState<WarehouseDetail>({
    warehouse: null,
    stats: null,
    products: [],
    movements: [],
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  const refresh = useCallback(() => setTick((t) => t + 1), [])

  useEffect(() => {
    let cancelled = false

    Promise.all([
      getWarehouseById(id),
      getWarehouseStats(id),
      getProductsByWarehouse(id),
      getMovementsByWarehouse(id, 10),
    ])
      .then(([warehouse, stats, products, movements]) => {
        if (cancelled) return
        setData({ warehouse, stats, products, movements })
        setError(null)
      })
      .catch((err) => {
        if (cancelled) return
        logError("useAsyncData", err)
        setError(USER_MSG.load)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id, tick])

  return { data, loading, error, refresh }
}
