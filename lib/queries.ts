import { supabase } from "@/lib/supabase"
import { resolveDb, type DbClient } from "@/lib/db-client"
import { cachedQuery, invalidateCache, TTL } from "@/lib/cache"
import type {
  Warehouse,
  Product,
  Alert,
  KPI,
  StockHistoryPoint,
  StockEvolutionPoint,
  StockMovement,
  UserProfile,
  Role,
  WarehouseStats,
  CreateWarehouseInput,
} from "@/types"

// ----- Types bruts Supabase (snake_case) -----

interface WarehouseRow {
  id: number
  name: string
  location: string
  capacity: number
  current_stock: number
  status: Warehouse["status"]
  created_at: string
}

interface ProductRow {
  id: number
  name: string
  warehouse_id: number
  quantity: number
  threshold: number
  unit: string
  created_at: string
}

interface AlertRow {
  id: number
  product_id: number
  warehouse_id: number
  message: string
  urgency: Alert["urgency"]
  resolved: boolean
  created_at: string
}

interface StockMovementRow {
  id: number
  product_id: number
  type: "in" | "out"
  quantity: number
  note: string | null
  created_at: string
}

// ----- Mappers snake_case -> camelCase -----

function mapWarehouse(row: WarehouseRow): Warehouse {
  return {
    id: row.id,
    name: row.name,
    location: row.location,
    capacity: row.capacity,
    currentStock: row.current_stock,
    status: row.status,
    createdAt: row.created_at,
  }
}

function mapProduct(row: ProductRow, warehouseName?: string): Product {
  return {
    id: row.id,
    name: row.name,
    warehouseId: row.warehouse_id,
    warehouseName,
    quantity: row.quantity,
    threshold: row.threshold,
    unit: row.unit,
    createdAt: row.created_at,
  }
}

function mapAlert(row: AlertRow): Alert {
  return {
    id: row.id,
    productId: row.product_id,
    warehouseId: row.warehouse_id,
    message: row.message,
    urgency: row.urgency,
    resolved: row.resolved,
    createdAt: row.created_at,
  }
}

interface UserProfileRow {
  id: string
  email: string
  full_name: string | null
  role: Role
  warehouse_id: number | null
  created_at: string
}

function mapUserProfile(
  row: UserProfileRow,
  warehouseName?: string
): UserProfile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name ?? "",
    role: row.role,
    warehouseId: row.warehouse_id,
    warehouseName,
    createdAt: row.created_at,
  }
}

function mapStockMovement(
  row: StockMovementRow,
  productName?: string
): StockMovement {
  return {
    id: row.id,
    productId: row.product_id,
    productName,
    type: row.type,
    quantity: row.quantity,
    note: row.note ?? undefined,
    createdAt: row.created_at,
  }
}

// Ordre de priorité des urgences (du plus grave au moins grave)
const URGENCY_ORDER: Record<Alert["urgency"], number> = {
  critique: 0,
  moyenne: 1,
  faible: 2,
}

// ----- Queries -----

export async function getWarehouses(): Promise<Warehouse[]> {
  return cachedQuery("warehouses", TTL.STATIC, async () => {
    try {
      const { data, error } = await supabase
        .from("warehouses")
        .select("*")
        .order("name", { ascending: true })

      if (error) throw error
      return (data as WarehouseRow[]).map(mapWarehouse)
    } catch (error) {
      console.error("getWarehouses error:", error)
      throw new Error("Impossible de charger les entrepôts.")
    }
  })
}

export async function getWarehouseById(id: number): Promise<Warehouse | null> {
  return cachedQuery(`warehouse:${id}`, TTL.STATIC, async () => {
    try {
      const { data, error } = await supabase
        .from("warehouses")
        .select("*")
        .eq("id", id)
        .maybeSingle()

      if (error) throw error
      return data ? mapWarehouse(data as WarehouseRow) : null
    } catch (error) {
      console.error("getWarehouseById error:", error)
      throw new Error("Impossible de charger l'entrepôt demandé.")
    }
  })
}

export async function getProducts(): Promise<Product[]> {
  return cachedQuery("products", TTL.STATIC, async () => {
    try {
      const [productsRes, warehousesRes] = await Promise.all([
        supabase.from("products").select("*").order("name", { ascending: true }),
        supabase.from("warehouses").select("id, name"),
      ])

      if (productsRes.error) throw productsRes.error
      if (warehousesRes.error) throw warehousesRes.error

      const warehouseMap = new Map<number, string>(
        (warehousesRes.data as Pick<WarehouseRow, "id" | "name">[]).map((w) => [
          w.id,
          w.name,
        ])
      )

      return (productsRes.data as ProductRow[]).map((row) =>
        mapProduct(row, warehouseMap.get(row.warehouse_id))
      )
    } catch (error) {
      console.error("getProducts error:", error)
      throw new Error("Impossible de charger les produits.")
    }
  })
}

export async function getProductsByWarehouse(
  warehouseId: number
): Promise<Product[]> {
  return cachedQuery(`products:wh:${warehouseId}`, TTL.STATIC, async () => {
    try {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("warehouse_id", warehouseId)
        .order("name", { ascending: true })

      if (error) throw error
      return (data as ProductRow[]).map((row) => mapProduct(row))
    } catch (error) {
      console.error("getProductsByWarehouse error:", error)
      throw new Error("Impossible de charger les produits de l'entrepôt.")
    }
  })
}

export async function getActiveAlerts(): Promise<Alert[]> {
  return cachedQuery("alerts", TTL.DYNAMIC, async () => {
    try {
      const { data, error } = await supabase
        .from("alerts")
        .select("*")
        .eq("resolved", false)
        .order("created_at", { ascending: false })

      if (error) throw error

      return (data as AlertRow[])
        .map(mapAlert)
        .sort((a, b) => URGENCY_ORDER[a.urgency] - URGENCY_ORDER[b.urgency])
    } catch (error) {
      console.error("getActiveAlerts error:", error)
      throw new Error("Impossible de charger les alertes actives.")
    }
  })
}

export async function getKPIs(): Promise<KPI> {
  return cachedQuery("kpis", TTL.DYNAMIC, async () => {
   try {
    const [warehousesRes, productsRes, alertsRes] = await Promise.all([
      supabase.from("warehouses").select("capacity, current_stock"),
      supabase.from("products").select("id", { count: "exact", head: true }),
      supabase
        .from("alerts")
        .select("urgency")
        .eq("resolved", false)
        .eq("urgency", "critique"),
    ])

    if (warehousesRes.error) throw warehousesRes.error
    if (productsRes.error) throw productsRes.error
    if (alertsRes.error) throw alertsRes.error

    const warehouses = warehousesRes.data as Pick<
      WarehouseRow,
      "capacity" | "current_stock"
    >[]

    const totalCapacity = warehouses.reduce((sum, w) => sum + w.capacity, 0)
    const totalStock = warehouses.reduce((sum, w) => sum + w.current_stock, 0)
    const fillRate =
      totalCapacity > 0 ? Math.round((totalStock / totalCapacity) * 100) : 0

    return {
      totalWarehouses: warehouses.length,
      criticalAlerts: alertsRes.data?.length ?? 0,
      totalProducts: productsRes.count ?? 0,
      fillRate,
    }
   } catch (error) {
    console.error("getKPIs error:", error)
    throw new Error("Impossible de calculer les indicateurs.")
   }
  })
}

export async function getStockHistory(): Promise<StockHistoryPoint[]> {
  return cachedQuery("stock-history", TTL.DYNAMIC, async () => {
    try {
    const since = new Date()
    since.setDate(since.getDate() - 6)
    since.setHours(0, 0, 0, 0)

    const { data, error } = await supabase
      .from("stock_movements")
      .select("type, quantity, created_at")
      .gte("created_at", since.toISOString())
      .order("created_at", { ascending: true })

    if (error) throw error

    const rows = data as Pick<
      StockMovementRow,
      "type" | "quantity" | "created_at"
    >[]

    // Initialise les 7 derniers jours à 0 pour garantir une série continue
    const buckets = new Map<string, number>()
    for (let i = 0; i < 7; i++) {
      const day = new Date(since)
      day.setDate(since.getDate() + i)
      buckets.set(day.toISOString().slice(0, 10), 0)
    }

    for (const row of rows) {
      const key = row.created_at.slice(0, 10)
      if (!buckets.has(key)) continue
      const delta = row.type === "out" ? -row.quantity : row.quantity
      buckets.set(key, (buckets.get(key) ?? 0) + delta)
    }

    return Array.from(buckets.entries()).map(([date, quantity]) => ({
      date,
      quantity,
    }))
    } catch (error) {
      console.error("getStockHistory error:", error)
      throw new Error("Impossible de charger l'historique des stocks.")
    }
  })
}

// ----- Utilisateurs (v2.0) -----

export async function getUsers(): Promise<UserProfile[]> {
  return cachedQuery("users", TTL.STATIC, async () => {
    try {
      const [usersRes, warehousesRes] = await Promise.all([
        supabase
          .from("user_profiles")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase.from("warehouses").select("id, name"),
      ])

      if (usersRes.error) throw usersRes.error
      if (warehousesRes.error) throw warehousesRes.error

      const warehouseMap = new Map<number, string>(
        (warehousesRes.data as Pick<WarehouseRow, "id" | "name">[]).map((w) => [
          w.id,
          w.name,
        ])
      )

      return (usersRes.data as UserProfileRow[]).map((row) =>
        mapUserProfile(
          row,
          row.warehouse_id != null
            ? warehouseMap.get(row.warehouse_id)
            : undefined
        )
      )
    } catch (error) {
      console.error("getUsers error:", error)
      throw new Error("Impossible de charger les utilisateurs.")
    }
  })
}

export async function updateUserRole(
  userId: string,
  role: Role
): Promise<void> {
  try {
    const { error } = await supabase
      .from("user_profiles")
      .update({ role })
      .eq("id", userId)

    if (error) throw error
    invalidateCache("users")
  } catch (error) {
    console.error("updateUserRole error:", error)
    throw new Error("Impossible de modifier le rôle de l'utilisateur.")
  }
}

export async function assignUserWarehouse(
  userId: string,
  warehouseId: number | null
): Promise<void> {
  try {
    const { error } = await supabase
      .from("user_profiles")
      .update({ warehouse_id: warehouseId })
      .eq("id", userId)

    if (error) throw error
    invalidateCache("users")
  } catch (error) {
    console.error("assignUserWarehouse error:", error)
    throw new Error("Impossible d'assigner l'entrepôt.")
  }
}

export async function getUsersByWarehouse(
  warehouseId: number
): Promise<UserProfile[]> {
  try {
    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("warehouse_id", warehouseId)
      .order("full_name", { ascending: true })

    if (error) throw error
    return (data as UserProfileRow[]).map((row) => mapUserProfile(row))
  } catch (error) {
    console.error("getUsersByWarehouse error:", error)
    throw new Error("Impossible de charger les utilisateurs de l'entrepôt.")
  }
}

// ----- CRUD entrepôts & mouvements (v2.0) -----

export async function createWarehouse(
  input: CreateWarehouseInput
): Promise<Warehouse> {
  try {
    const { data, error } = await supabase
      .from("warehouses")
      .insert({
        name: input.name,
        location: input.location,
        capacity: input.capacity,
        current_stock: 0,
        status: "nominal",
      })
      .select("*")
      .single()

    if (error) throw error
    invalidateCache()
    return mapWarehouse(data as WarehouseRow)
  } catch (error) {
    console.error("createWarehouse error:", error)
    throw new Error("Impossible de créer l'entrepôt.")
  }
}

export async function updateWarehouse(
  id: number,
  input: Partial<CreateWarehouseInput>
): Promise<void> {
  try {
    const { error } = await supabase
      .from("warehouses")
      .update(input)
      .eq("id", id)

    if (error) throw error
    invalidateCache()
  } catch (error) {
    console.error("updateWarehouse error:", error)
    throw new Error("Impossible de mettre à jour l'entrepôt.")
  }
}

export async function deleteWarehouse(id: number): Promise<void> {
  try {
    const { error } = await supabase
      .from("warehouses")
      .delete()
      .eq("id", id)

    if (error) throw error
    invalidateCache()
  } catch (error) {
    console.error("deleteWarehouse error:", error)
    throw new Error("Impossible de supprimer l'entrepôt.")
  }
}

/** Recalcule warehouses.current_stock depuis la somme des produits. */
export async function syncWarehouseCurrentStock(
  warehouseId: number,
  db?: DbClient
): Promise<void> {
  const client = resolveDb(db)

  const { data, error } = await client
    .from("products")
    .select("quantity")
    .eq("warehouse_id", warehouseId)

  if (error) throw error

  const total = (data as Pick<ProductRow, "quantity">[]).reduce(
    (sum, p) => sum + p.quantity,
    0
  )

  const { error: updateError } = await client
    .from("warehouses")
    .update({ current_stock: total })
    .eq("id", warehouseId)

  if (updateError) throw updateError
}

// Ajoute un mouvement de stock et met à jour la quantité du produit.
export async function addStockMovement(
  productId: number,
  type: "in" | "out",
  quantity: number,
  note?: string
): Promise<void> {
  try {
    const { data: productData, error: productError } = await supabase
      .from("products")
      .select("quantity, warehouse_id")
      .eq("id", productId)
      .single()

    if (productError) throw productError

    const row = productData as Pick<ProductRow, "quantity" | "warehouse_id">
    const current = row.quantity
    const delta = type === "out" ? -quantity : quantity
    const nextQuantity = Math.max(0, current + delta)

    const { error: updateError } = await supabase
      .from("products")
      .update({ quantity: nextQuantity })
      .eq("id", productId)
    if (updateError) throw updateError

    const { error: movementError } = await supabase
      .from("stock_movements")
      .insert({ product_id: productId, type, quantity, note: note ?? null })

    if (movementError) {
      // Rollback quantité si l'insert mouvement échoue
      await supabase
        .from("products")
        .update({ quantity: current })
        .eq("id", productId)
      throw movementError
    }

    await syncWarehouseCurrentStock(row.warehouse_id)
    invalidateCache()
  } catch (error) {
    console.error("addStockMovement error:", error)
    throw new Error("Impossible d'enregistrer le mouvement de stock.")
  }
}

export async function getWarehouseStats(
  warehouseId: number
): Promise<WarehouseStats> {
  return cachedQuery(`warehouse-stats:${warehouseId}`, TTL.DYNAMIC, async () => {
    try {
      const [warehouseRes, productsRes, alertsRes] = await Promise.all([
        supabase
          .from("warehouses")
          .select("capacity, current_stock")
          .eq("id", warehouseId)
          .single(),
        supabase
          .from("products")
          .select("quantity")
          .eq("warehouse_id", warehouseId),
        supabase
          .from("alerts")
          .select("id", { count: "exact", head: true })
          .eq("warehouse_id", warehouseId)
          .eq("resolved", false),
      ])

      if (warehouseRes.error) throw warehouseRes.error
      if (productsRes.error) throw productsRes.error
      if (alertsRes.error) throw alertsRes.error

      const warehouse = warehouseRes.data as Pick<
        WarehouseRow,
        "capacity" | "current_stock"
      >
      const products = productsRes.data as Pick<ProductRow, "quantity">[]

      const fillRate =
        warehouse.capacity > 0
          ? Math.round((warehouse.current_stock / warehouse.capacity) * 100)
          : 0

      return {
        capacity: warehouse.capacity,
        currentStock: warehouse.current_stock,
        fillRate,
        productsCount: products.length,
        activeAlerts: alertsRes.count ?? 0,
      }
    } catch (error) {
      console.error("getWarehouseStats error:", error)
      throw new Error("Impossible de calculer les statistiques de l'entrepôt.")
    }
  })
}

// Récupère les N derniers mouvements (tous entrepôts), avec nom de produit.
export async function getRecentMovements(
  limit = 5
): Promise<StockMovement[]> {
  return cachedQuery(`recent-movements:${limit}`, TTL.DYNAMIC, async () => {
    try {
      const { data, error } = await supabase
        .from("stock_movements")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit)

      if (error) throw error

      const rows = data as StockMovementRow[]
      const productIds = Array.from(new Set(rows.map((r) => r.product_id)))

      const { data: productsData, error: productsError } = await supabase
        .from("products")
        .select("id, name")
        .in("id", productIds.length > 0 ? productIds : [-1])

      if (productsError) throw productsError

      const productMap = new Map<number, string>(
        (productsData as Pick<ProductRow, "id" | "name">[] | null)?.map((p) => [
          p.id,
          p.name,
        ]) ?? []
      )

      return rows.map((row) =>
        mapStockMovement(row, productMap.get(row.product_id))
      )
    } catch (error) {
      console.error("getRecentMovements error:", error)
      throw new Error("Impossible de charger l'activité récente.")
    }
  })
}

// Mouvements récents d'un entrepôt précis (via ses produits).
export async function getMovementsByWarehouse(
  warehouseId: number,
  limit = 10
): Promise<StockMovement[]> {
  return cachedQuery(
    `movements:wh:${warehouseId}:${limit}`,
    TTL.DYNAMIC,
    async () => {
      try {
        const { data: productsData, error: productsError } = await supabase
          .from("products")
          .select("id, name")
          .eq("warehouse_id", warehouseId)

        if (productsError) throw productsError

        const products = productsData as Pick<ProductRow, "id" | "name">[]
        const productMap = new Map<number, string>(
          products.map((p) => [p.id, p.name])
        )
        const productIds = products.map((p) => p.id)

        if (productIds.length === 0) return []

        const { data, error } = await supabase
          .from("stock_movements")
          .select("*")
          .in("product_id", productIds)
          .order("created_at", { ascending: false })
          .limit(limit)

        if (error) throw error

        return (data as StockMovementRow[]).map((row) =>
          mapStockMovement(row, productMap.get(row.product_id))
        )
      } catch (error) {
        console.error("getMovementsByWarehouse error:", error)
        throw new Error("Impossible de charger les mouvements de l'entrepôt.")
      }
    }
  )
}

// Nombre d'alertes actives par entrepôt (pour les cards).
export async function getActiveAlertCountByWarehouse(): Promise<
  Map<number, number>
> {
  return cachedQuery("alert-counts", TTL.DYNAMIC, async () => {
    try {
      const { data, error } = await supabase
        .from("alerts")
        .select("warehouse_id")
        .eq("resolved", false)

      if (error) throw error

      const counts = new Map<number, number>()
      for (const row of data as Pick<AlertRow, "warehouse_id">[]) {
        counts.set(row.warehouse_id, (counts.get(row.warehouse_id) ?? 0) + 1)
      }
      return counts
    } catch (error) {
      console.error("getActiveAlertCountByWarehouse error:", error)
      return new Map()
    }
  })
}

function formatChartDate(iso: string): string {
  const d = new Date(iso)
  const day = String(d.getDate()).padStart(2, "0")
  const month = String(d.getMonth() + 1).padStart(2, "0")
  return `${day}/${month}`
}

function buildStockEvolutionSeries(
  rows: Pick<StockMovementRow, "type" | "quantity" | "created_at">[],
  days: number,
  currentStockBaseline = 0
): StockEvolutionPoint[] {
  const since = new Date()
  since.setDate(since.getDate() - (days - 1))
  since.setHours(0, 0, 0, 0)

  const buckets = new Map<
    string,
    { totalIn: number; totalOut: number; sortKey: string }
  >()

  for (let i = 0; i < days; i++) {
    const day = new Date(since)
    day.setDate(since.getDate() + i)
    const sortKey = day.toISOString().slice(0, 10)
    buckets.set(sortKey, { totalIn: 0, totalOut: 0, sortKey })
  }

  for (const row of rows) {
    const sortKey = row.created_at.slice(0, 10)
    const bucket = buckets.get(sortKey)
    if (!bucket) continue
    if (row.type === "in") bucket.totalIn += row.quantity
    else bucket.totalOut += row.quantity
  }

  const sorted = Array.from(buckets.values()).sort((a, b) =>
    a.sortKey.localeCompare(b.sortKey)
  )

  const totalNet = sorted.reduce(
    (sum, b) => sum + (b.totalIn - b.totalOut),
    0
  )
  let cumulative = Math.max(0, currentStockBaseline - totalNet)

  return sorted.map((b) => {
    const netBalance = b.totalIn - b.totalOut
    cumulative += netBalance
    return {
      date: formatChartDate(b.sortKey),
      totalIn: b.totalIn,
      totalOut: b.totalOut,
      netBalance,
      stockLevel: Math.max(0, cumulative),
    }
  })
}

/** Évolution agrégée des stocks (tous entrepôts) sur N jours. */
export async function getStockEvolution(
  days = 30
): Promise<StockEvolutionPoint[]> {
  return cachedQuery(`stock-evolution:${days}`, TTL.DYNAMIC, async () => {
    try {
      const since = new Date()
      since.setDate(since.getDate() - days)
      since.setHours(0, 0, 0, 0)
      const sinceIso = since.toISOString()

      const [movementsRes, productsRes] = await Promise.all([
        supabase
          .from("stock_movements")
          .select("type, quantity, created_at")
          .gte("created_at", sinceIso)
          .order("created_at", { ascending: true }),
        supabase.from("products").select("quantity"),
      ])

      if (movementsRes.error) throw movementsRes.error
      if (productsRes.error) throw productsRes.error

      const baseline = (productsRes.data as Pick<ProductRow, "quantity">[]).reduce(
        (sum, p) => sum + (p.quantity ?? 0),
        0
      )

      return buildStockEvolutionSeries(
        movementsRes.data as Pick<
          StockMovementRow,
          "type" | "quantity" | "created_at"
        >[],
        days,
        baseline
      )
    } catch (error) {
      console.error("getStockEvolution error:", error)
      throw new Error("Impossible de charger l'évolution des stocks.")
    }
  })
}

/** Évolution des stocks pour un entrepôt donné. */
export async function getStockEvolutionByWarehouse(
  warehouseId: number,
  days = 30
): Promise<StockEvolutionPoint[]> {
  return cachedQuery(
    `stock-evolution:wh:${warehouseId}:${days}`,
    TTL.DYNAMIC,
    async () => {
      try {
        const { data: productsData, error: productsError } = await supabase
          .from("products")
          .select("id, quantity")
          .eq("warehouse_id", warehouseId)

        if (productsError) throw productsError
        const products = productsData as Pick<ProductRow, "id" | "quantity">[]
        const baseline = products.reduce((sum, p) => sum + (p.quantity ?? 0), 0)
        const productIds = products.map((p) => p.id)

        if (productIds.length === 0) {
          return buildStockEvolutionSeries([], days, baseline)
        }

        const since = new Date()
        since.setDate(since.getDate() - days)
        since.setHours(0, 0, 0, 0)

        const { data, error } = await supabase
          .from("stock_movements")
          .select("type, quantity, created_at")
          .in("product_id", productIds)
          .gte("created_at", since.toISOString())
          .order("created_at", { ascending: true })

        if (error) throw error
        return buildStockEvolutionSeries(
          data as Pick<StockMovementRow, "type" | "quantity" | "created_at">[],
          days,
          baseline
        )
      } catch (error) {
        console.error("getStockEvolutionByWarehouse error:", error)
        throw new Error(
          "Impossible de charger l'évolution des stocks de l'entrepôt."
        )
      }
    }
  )
}

export async function getProductById(id: number): Promise<Product | null> {
  return cachedQuery(`product:${id}`, TTL.STATIC, async () => {
    try {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("id", id)
        .maybeSingle()

      if (error) throw error
      if (!data) return null

      const row = data as ProductRow
      const { data: wh } = await supabase
        .from("warehouses")
        .select("name")
        .eq("id", row.warehouse_id)
        .maybeSingle()

      return mapProduct(
        row,
        (wh as Pick<WarehouseRow, "name"> | null)?.name
      )
    } catch (error) {
      console.error("getProductById error:", error)
      throw new Error("Impossible de charger le produit.")
    }
  })
}

export async function getMovementsByProduct(
  productId: number,
  limit = 100
): Promise<StockMovement[]> {
  return cachedQuery(`movements:product:${productId}`, TTL.DYNAMIC, async () => {
    try {
      const { data, error } = await supabase
        .from("stock_movements")
        .select("*")
        .eq("product_id", productId)
        .order("created_at", { ascending: false })
        .limit(limit)

      if (error) throw error
      return (data as StockMovementRow[]).map((row) => mapStockMovement(row))
    } catch (error) {
      console.error("getMovementsByProduct error:", error)
      throw new Error("Impossible de charger les mouvements du produit.")
    }
  })
}

/** Tous les mouvements depuis N jours (pour PredictService). */
export async function getMovementsSince(
  days = 90
): Promise<StockMovement[]> {
  return cachedQuery(`movements:since:${days}`, TTL.DYNAMIC, async () => {
    try {
      const since = new Date()
      since.setDate(since.getDate() - days)

      const { data, error } = await supabase
        .from("stock_movements")
        .select("*")
        .gte("created_at", since.toISOString())
        .order("created_at", { ascending: false })

      if (error) throw error
      return (data as StockMovementRow[]).map((row) => mapStockMovement(row))
    } catch (error) {
      console.error("getMovementsSince error:", error)
      throw new Error("Impossible de charger l'historique des mouvements.")
    }
  })
}
