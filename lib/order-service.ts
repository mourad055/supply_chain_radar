import { resolveDb, type DbClient } from "@/lib/db-client"
import { supabase } from "@/lib/supabase"
import { calculateOrderCost } from "@/lib/dapi-service"
import {
  analyzeProduct,
  toPredictMovement,
  type ProductData,
} from "@/lib/predict-service"
import {
  getMovementsByProduct,
  getProductById,
  getWarehouses,
} from "@/lib/queries"
import { invalidateCache } from "@/lib/cache"
import { getSuppliers as fetchSuppliers } from "@/lib/supplier-service"
import { USER_MSG, logError } from "@/lib/user-errors"
import type {
  ApiResult,
  CreateOrderInput,
  OrderStatus,
  PurchaseOrder,
} from "@/types"

export { getSuppliers } from "@/lib/supplier-service"

interface PurchaseOrderRow {
  id: number
  order_number: string
  product_id: number
  warehouse_id: number
  supplier_id: number
  quantity: number
  unit_cost: number
  total_cost: number
  currency: string
  status: OrderStatus
  predicted: boolean
  expected_delivery: string | null
  notes: string | null
  created_at: string
}

function mapOrder(
  row: PurchaseOrderRow,
  extras?: {
    productName?: string
    warehouseName?: string
    supplierName?: string
  }
): PurchaseOrder {
  return {
    id: row.id,
    orderNumber: row.order_number,
    productId: row.product_id,
    warehouseId: row.warehouse_id,
    supplierId: row.supplier_id,
    quantity: Number(row.quantity),
    unitCost: Number(row.unit_cost),
    totalCost: Number(row.total_cost),
    currency: row.currency,
    status: row.status,
    predicted: row.predicted,
    expectedDelivery: row.expected_delivery,
    notes: row.notes,
    createdAt: row.created_at,
    productName: extras?.productName,
    warehouseName: extras?.warehouseName,
    supplierName: extras?.supplierName,
  }
}

function generateOrderNumber(): string {
  const ts = Date.now().toString(36).toUpperCase()
  return `CMD-${ts}`
}


export interface OrderFilters {
  status?: OrderStatus
  warehouseId?: number
  productId?: number
}

export async function getOrders(
  filters?: OrderFilters
): Promise<PurchaseOrder[]> {
  let query = supabase
    .from("purchase_orders")
    .select("*")
    .order("created_at", { ascending: false })

  if (filters?.status) query = query.eq("status", filters.status)
  if (filters?.warehouseId) query = query.eq("warehouse_id", filters.warehouseId)
  if (filters?.productId) query = query.eq("product_id", filters.productId)

  const { data, error } = await query
  if (error) {
    logError("getOrders", error)
    throw new Error(USER_MSG.loadOrders)
  }

  const rows = data as PurchaseOrderRow[]
  if (rows.length === 0) return []

  const [productsRes, warehousesRes, suppliersRes] = await Promise.all([
    supabase.from("products").select("id, name"),
    supabase.from("warehouses").select("id, name"),
    supabase.from("suppliers").select("id, name"),
  ])

  const productMap = new Map(
    (productsRes.data as { id: number; name: string }[] | null)?.map((p) => [
      p.id,
      p.name,
    ]) ?? []
  )
  const warehouseMap = new Map(
    (warehousesRes.data as { id: number; name: string }[] | null)?.map((w) => [
      w.id,
      w.name,
    ]) ?? []
  )
  const supplierMap = new Map(
    (suppliersRes.data as { id: number; name: string }[] | null)?.map((s) => [
      s.id,
      s.name,
    ]) ?? []
  )

  return rows.map((row) =>
    mapOrder(row, {
      productName: productMap.get(row.product_id),
      warehouseName: warehouseMap.get(row.warehouse_id),
      supplierName: supplierMap.get(row.supplier_id),
    })
  )
}

export async function createOrder(
  orderData: CreateOrderInput,
  db?: DbClient
): Promise<ApiResult<PurchaseOrder>> {
  try {
    const client = resolveDb(db)
    const cost = await calculateOrderCost(
      orderData.productId,
      orderData.quantity,
      client
    )

    const { data, error } = await client
      .from("purchase_orders")
      .insert({
        order_number: generateOrderNumber(),
        product_id: orderData.productId,
        warehouse_id: orderData.warehouseId,
        supplier_id: orderData.supplierId,
        quantity: orderData.quantity,
        unit_cost: cost.unitCost,
        total_cost: cost.totalCost,
        currency: cost.currency,
        status: "pending",
        predicted: orderData.predicted ?? false,
        expected_delivery: orderData.expectedDelivery ?? null,
        notes: orderData.notes ?? null,
      })
      .select("*")
      .single()

    if (error) throw error
    invalidateCache()
    return {
      success: true,
      data: mapOrder(data as PurchaseOrderRow),
      message: "Commande créée.",
    }
  } catch (error) {
    logError("createOrder", error)
    return {
      success: false,
      data: null,
      message: USER_MSG.create,
    }
  }
}

export async function createAutoOrder(
  productId: number,
  warehouseId: number
): Promise<ApiResult<PurchaseOrder>> {
  const product = await getProductById(productId)
  if (!product) {
    return { success: false, data: null, message: "Produit introuvable." }
  }

  const warehouses = await getWarehouses()
  const warehouse = warehouses.find((w) => w.id === warehouseId)
  if (!warehouse) {
    return { success: false, data: null, message: "Entrepôt introuvable." }
  }

  const movements = await getMovementsByProduct(productId, 200)
  const productData: ProductData = {
    id: product.id,
    name: product.name,
    quantity: product.quantity,
    threshold: product.threshold,
    unit: product.unit,
    movements: movements.map(toPredictMovement),
  }

  const prediction = analyzeProduct(
    productData,
    warehouse.name,
    warehouse.capacity
  )

  const suppliers = await fetchSuppliers()
  const best = suppliers[0]
  if (!best) {
    return { success: false, data: null, message: "Aucun fournisseur actif." }
  }

  return createOrder({
    productId,
    warehouseId,
    supplierId: best.id,
    quantity: prediction.reorderQuantity,
    predicted: true,
  })
}

export async function updateOrderStatus(
  orderId: number,
  status: OrderStatus
): Promise<ApiResult<null>> {
  try {
    const { error } = await supabase
      .from("purchase_orders")
      .update({ status })
      .eq("id", orderId)

    if (error) throw error
    invalidateCache()
    return { success: true, data: null, message: "Statut mis à jour." }
  } catch (error) {
    logError("updateOrderStatus", error)
    return {
      success: false,
      data: null,
      message: USER_MSG.update,
    }
  }
}
