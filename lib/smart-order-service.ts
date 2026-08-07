import { resolveDb, type DbClient } from "@/lib/db-client"
import { invalidateCache } from "@/lib/cache"
import { calculateOrderCost } from "@/lib/dapi-service"
import { createOrder } from "@/lib/order-service"
import {
  analyzeProduct,
  calculateReorderQuantity,
  toPredictMovement,
  type ProductData,
} from "@/lib/predict-service"
import {
  getMovementsByProduct,
  getProductById,
  getProducts,
  getWarehouses,
  syncWarehouseCurrentStock,
} from "@/lib/queries"
import { getSuppliers } from "@/lib/supplier-service"
import { logError } from "@/lib/user-errors"
import type {
  ApiResult,
  ExecuteDecisionResult,
  SmartOrderDecision,
  SmartOrderHistoryEntry,
  StockTransfer,
  TransferStatus,
  TransferTrigger,
} from "@/types"

export const TRANSFER_TRANSPORT_COST_XAF = 15_000

interface TransferCandidate {
  fromWarehouseId: number
  fromWarehouseName: string
  fromProductId: number
  surplus: number
  transferableQty: number
}

interface StockTransferRow {
  id: number
  product_id: number
  from_warehouse_id: number
  to_warehouse_id: number
  quantity: number
  status: TransferStatus
  triggered_by: TransferTrigger
  ai_reasoning: string | null
  requested_at: string
  approved_at: string | null
  delivered_at: string | null
}

function mapTransfer(
  row: StockTransferRow,
  extras?: {
    productName?: string
    fromWarehouseName?: string
    toWarehouseName?: string
  }
): StockTransfer {
  return {
    id: row.id,
    productId: row.product_id,
    productName: extras?.productName,
    fromWarehouseId: row.from_warehouse_id,
    fromWarehouseName: extras?.fromWarehouseName,
    toWarehouseId: row.to_warehouse_id,
    toWarehouseName: extras?.toWarehouseName,
    quantity: row.quantity,
    status: row.status,
    triggeredBy: row.triggered_by,
    aiReasoning: row.ai_reasoning,
    requestedAt: row.requested_at,
    approvedAt: row.approved_at,
    deliveredAt: row.delivered_at,
  }
}

export function isStockCritical(
  fillRate: number,
  daysUntilStockout: number
): boolean {
  return fillRate < 25 || (daysUntilStockout <= 3 && daysUntilStockout !== Infinity)
}

function findBestTransferCandidate(
  targetProduct: ProductData,
  targetWarehouseId: number,
  quantityNeeded: number,
  allProducts: Awaited<ReturnType<typeof getProducts>>,
  warehouses: Awaited<ReturnType<typeof getWarehouses>>
): TransferCandidate | null {
  const whMap = new Map(warehouses.map((w) => [w.id, w.name]))
  const candidates: TransferCandidate[] = []

  for (const other of allProducts) {
    if (other.warehouseId === targetWarehouseId) continue
    if (other.name.toLowerCase() !== targetProduct.name.toLowerCase()) continue

    const surplus = other.quantity - other.threshold * 2
    if (surplus > quantityNeeded / 2) {
      candidates.push({
        fromWarehouseId: other.warehouseId,
        fromWarehouseName: whMap.get(other.warehouseId) ?? `Entrepôt #${other.warehouseId}`,
        fromProductId: other.id,
        surplus,
        transferableQty: Math.min(Math.floor(surplus), quantityNeeded),
      })
    }
  }

  if (candidates.length === 0) return null
  candidates.sort((a, b) => b.surplus - a.surplus)
  return candidates[0]
}

export interface GroqSmartChoice {
  choix: "transfer" | "supplier"
  raison: string
}

/** Analyse locale (sans Groq) — le raisonnement Groq est injecté via applyGroqChoice. */
export async function analyzeAndDecide(
  productId: number,
  warehouseId: number,
  groqChoice?: GroqSmartChoice | null
): Promise<SmartOrderDecision> {
  const product = await getProductById(productId)
  if (!product) {
    return noneDecision(productId, warehouseId, "Produit introuvable.")
  }

  const warehouses = await getWarehouses()
  const warehouse = warehouses.find((w) => w.id === warehouseId)
  if (!warehouse) {
    return noneDecision(productId, warehouseId, "Entrepôt introuvable.", product.name)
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

  const urgency: SmartOrderDecision["urgency"] =
    prediction.urgencyLevel === "critique" ? "critique" : "warning"

  if (!isStockCritical(prediction.fillRate, prediction.daysUntilStockout)) {
    return {
      type: "none",
      productId,
      productName: product.name,
      toWarehouseId: warehouseId,
      toWarehouseName: warehouse.name,
      quantity: 0,
      estimatedCostXAF: 0,
      savingsXAF: 0,
      urgency,
      reasoning: "Stock non critique — aucune action requise.",
      confidenceScore: prediction.confidenceScore,
      autoExecute: false,
      transferAvailable: false,
    }
  }

  const quantityNeeded = calculateReorderQuantity(
    prediction.dailyConsumption,
    product.threshold,
    product.quantity
  )

  const allProducts = await getProducts()
  const transferCandidate = findBestTransferCandidate(
    productData,
    warehouseId,
    quantityNeeded,
    allProducts,
    warehouses
  )

  const suppliers = await getSuppliers()
  const bestSupplier = suppliers[0]
  let supplierCostXAF = 0
  const supplierQty = quantityNeeded

  if (bestSupplier) {
    const cost = await calculateOrderCost(productId, supplierQty)
    supplierCostXAF = cost.totalCost
  }

  const transferCostXAF = TRANSFER_TRANSPORT_COST_XAF
  const transferQty = transferCandidate?.transferableQty ?? 0
  const savingsXAF = transferCandidate
    ? Math.max(0, supplierCostXAF - transferCostXAF)
    : 0

  let preferTransfer = Boolean(transferCandidate)
  if (groqChoice) {
    preferTransfer = groqChoice.choix === "transfer" && Boolean(transferCandidate)
  } else if (transferCandidate && supplierCostXAF > 0) {
    preferTransfer = transferCostXAF < supplierCostXAF
  }

  const reasoning =
    groqChoice?.raison ??
    (preferTransfer && transferCandidate
      ? `Transfert interne depuis ${transferCandidate.fromWarehouseName} — économie estimée ${savingsXAF.toLocaleString("fr-FR")} XAF.`
      : bestSupplier
        ? `Commande fournisseur ${bestSupplier.name} (note ${bestSupplier.rating}).`
        : "Aucun fournisseur actif disponible.")

  const autoExecute =
    prediction.daysUntilStockout <= 2 &&
    prediction.confidenceScore >= 60 &&
    (preferTransfer ? Boolean(transferCandidate) : Boolean(bestSupplier))

  if (preferTransfer && transferCandidate) {
    return {
      type: "transfer",
      productId,
      productName: product.name,
      fromWarehouseId: transferCandidate.fromWarehouseId,
      fromWarehouseName: transferCandidate.fromWarehouseName,
      toWarehouseId: warehouseId,
      toWarehouseName: warehouse.name,
      quantity: transferQty,
      estimatedCostXAF: transferCostXAF,
      savingsXAF,
      urgency,
      reasoning,
      confidenceScore: prediction.confidenceScore,
      autoExecute,
      transferAvailable: true,
      supplierCostXAF,
      transferCostXAF,
      supplierId: bestSupplier?.id,
      supplierName: bestSupplier?.name,
    }
  }

  if (bestSupplier) {
    return {
      type: "supplier_order",
      productId,
      productName: product.name,
      toWarehouseId: warehouseId,
      toWarehouseName: warehouse.name,
      quantity: supplierQty,
      estimatedCostXAF: supplierCostXAF,
      savingsXAF: 0,
      urgency,
      reasoning,
      confidenceScore: prediction.confidenceScore,
      autoExecute,
      transferAvailable: Boolean(transferCandidate),
      supplierCostXAF,
      transferCostXAF: transferCandidate ? transferCostXAF : undefined,
      supplierId: bestSupplier.id,
      supplierName: bestSupplier.name,
    }
  }

  return noneDecision(
    productId,
    warehouseId,
    "Aucune option de réapprovisionnement disponible.",
    product.name,
    warehouse.name,
    prediction.confidenceScore
  )
}

function noneDecision(
  productId: number,
  warehouseId: number,
  reasoning: string,
  productName = "Produit",
  warehouseName = "Entrepôt",
  confidenceScore = 0
): SmartOrderDecision {
  return {
    type: "none",
    productId,
    productName,
    toWarehouseId: warehouseId,
    toWarehouseName: warehouseName,
    quantity: 0,
    estimatedCostXAF: 0,
    savingsXAF: 0,
    urgency: "warning",
    reasoning,
    confidenceScore,
    autoExecute: false,
    transferAvailable: false,
  }
}

export async function insertNotification(
  params: {
    userId?: string | null
    type: import("@/types").NotificationType
    title: string
    message: string
    metadata?: Record<string, unknown>
  },
  db?: DbClient
): Promise<void> {
  try {
    await resolveDb(db).from("notifications").insert({
      user_id: params.userId ?? null,
      type: params.type,
      title: params.title,
      message: params.message,
      metadata: params.metadata ?? null,
      read: false,
    })
  } catch (error) {
    logError("insertNotification", error)
  }
}

export async function logAgentDecision(
  params: {
    type: string
    productId?: number
    warehouseId?: number
    reasoning: string
    confidence: number
    action: string
    executed: boolean
    transferId?: number
    orderId?: number
    savingsXaf?: number
  },
  db?: DbClient
): Promise<void> {
  try {
    await resolveDb(db).from("agent_decisions").insert({
      type: params.type,
      product_id: params.productId ?? null,
      warehouse_id: params.warehouseId ?? null,
      reasoning: params.reasoning,
      confidence: params.confidence,
      action: params.action,
      executed: params.executed,
      transfer_id: params.transferId ?? null,
      order_id: params.orderId ?? null,
      savings_xaf: params.savingsXaf ?? 0,
    })
  } catch (error) {
    logError("logAgentDecision", error)
  }
}

export async function executeDecision(
  decision: SmartOrderDecision,
  userId?: string | null,
  db?: DbClient
): Promise<ExecuteDecisionResult> {
  const client = resolveDb(db)

  if (decision.type === "none") {
    return { success: false, type: "none", message: decision.reasoning }
  }

  const product = await getProductById(decision.productId)
  const unit = product?.unit ?? "unités"

  if (decision.type === "transfer") {
    if (!decision.fromWarehouseId) {
      return { success: false, type: "transfer", message: "Entrepôt source manquant." }
    }

    const { data, error } = await client
      .from("stock_transfers")
      .insert({
        product_id: decision.productId,
        from_warehouse_id: decision.fromWarehouseId,
        to_warehouse_id: decision.toWarehouseId,
        quantity: decision.quantity,
        status: "pending",
        triggered_by: "agent",
        ai_reasoning: decision.reasoning,
      })
      .select("*")
      .single()

    if (error) {
      logError("executeDecision transfer", error)
      return { success: false, type: "transfer", message: "Échec création transfert." }
    }

    const row = data as StockTransferRow
    const message = `${decision.quantity} ${unit} de ${decision.productName} transféré depuis ${decision.fromWarehouseName} vers ${decision.toWarehouseName}`

    await insertNotification(
      {
        userId,
        type: "auto_transfer",
        title: "Transfert automatique initié",
        message,
        metadata: { transferId: row.id, savingsXAF: decision.savingsXAF },
      },
      db
    )

    await logAgentDecision(
      {
        type: "auto_transfer",
        productId: decision.productId,
        warehouseId: decision.toWarehouseId,
        reasoning: decision.reasoning,
        confidence: decision.confidenceScore,
        action: message,
        executed: true,
        transferId: row.id,
        savingsXaf: decision.savingsXAF,
      },
      db
    )

    invalidateCache()
    return { success: true, type: "transfer", id: row.id, message }
  }

  if (!decision.supplierId) {
    return { success: false, type: "supplier_order", message: "Fournisseur manquant." }
  }

  const orderResult: ApiResult<import("@/types").PurchaseOrder> = await createOrder(
    {
      productId: decision.productId,
      warehouseId: decision.toWarehouseId,
      supplierId: decision.supplierId,
      quantity: decision.quantity,
      predicted: true,
      notes: `[Agent IA] ${decision.reasoning}`,
    },
    db
  )

  if (!orderResult.success || !orderResult.data) {
    return {
      success: false,
      type: "supplier_order",
      message: orderResult.message,
    }
  }

  const message = `${decision.quantity} ${unit} de ${decision.productName} commandé chez ${decision.supplierName} — ${decision.estimatedCostXAF.toLocaleString("fr-FR")} XAF`

  await insertNotification(
    {
      userId,
      type: "auto_order",
      title: "Commande automatique passée",
      message,
      metadata: { orderId: orderResult.data.id },
    },
    db
  )

  await logAgentDecision(
    {
      type: "auto_order",
      productId: decision.productId,
      warehouseId: decision.toWarehouseId,
      reasoning: decision.reasoning,
      confidence: decision.confidenceScore,
      action: message,
      executed: true,
      orderId: orderResult.data.id,
      savingsXaf: decision.savingsXAF,
    },
    db
  )

  invalidateCache()
  return {
    success: true,
    type: "supplier_order",
    id: orderResult.data.id,
    message,
  }
}

export async function getPendingTransfers(): Promise<StockTransfer[]> {
  try {
    const { data, error } = await resolveDb()
      .from("stock_transfers")
      .select("*")
      .in("status", ["pending", "approved", "in_transit"])
      .order("requested_at", { ascending: false })

    if (error) throw error
    const rows = (data ?? []) as StockTransferRow[]
    if (rows.length === 0) return []

    const [productsRes, warehousesRes] = await Promise.all([
      resolveDb().from("products").select("id, name"),
      resolveDb().from("warehouses").select("id, name"),
    ])

    const productMap = new Map(
      (productsRes.data as { id: number; name: string }[] | null)?.map((p) => [
        p.id,
        p.name,
      ]) ?? []
    )
    const whMap = new Map(
      (warehousesRes.data as { id: number; name: string }[] | null)?.map((w) => [
        w.id,
        w.name,
      ]) ?? []
    )

    return rows.map((row) =>
      mapTransfer(row, {
        productName: productMap.get(row.product_id),
        fromWarehouseName: whMap.get(row.from_warehouse_id),
        toWarehouseName: whMap.get(row.to_warehouse_id),
      })
    )
  } catch (error) {
    logError("getPendingTransfers", error)
    return []
  }
}

export async function getTransfersForWarehouse(
  warehouseId: number
): Promise<StockTransfer[]> {
  try {
    const { data, error } = await resolveDb()
      .from("stock_transfers")
      .select("*")
      .or(
        `from_warehouse_id.eq.${warehouseId},to_warehouse_id.eq.${warehouseId}`
      )
      .order("requested_at", { ascending: false })
      .limit(20)

    if (error) throw error
    const rows = (data ?? []) as StockTransferRow[]
    if (rows.length === 0) return []

    const [productsRes, warehousesRes] = await Promise.all([
      resolveDb().from("products").select("id, name"),
      resolveDb().from("warehouses").select("id, name"),
    ])

    const productMap = new Map(
      (productsRes.data as { id: number; name: string }[] | null)?.map((p) => [
        p.id,
        p.name,
      ]) ?? []
    )
    const whMap = new Map(
      (warehousesRes.data as { id: number; name: string }[] | null)?.map((w) => [
        w.id,
        w.name,
      ]) ?? []
    )

    return rows.map((row) =>
      mapTransfer(row, {
        productName: productMap.get(row.product_id),
        fromWarehouseName: whMap.get(row.from_warehouse_id),
        toWarehouseName: whMap.get(row.to_warehouse_id),
      })
    )
  } catch (error) {
    logError("getTransfersForWarehouse", error)
    return []
  }
}

async function applyTransferStockUpdate(transfer: StockTransfer): Promise<void> {
  const client = resolveDb()
  const allProducts = await getProducts()
  const target = allProducts.find((p) => p.id === transfer.productId)
  if (!target) return

  const sourceProduct = allProducts.find(
    (p) =>
      p.warehouseId === transfer.fromWarehouseId &&
      p.name.toLowerCase() === target.name.toLowerCase()
  )

  const { data: toRow } = await client
    .from("products")
    .select("quantity")
    .eq("id", transfer.productId)
    .single()

  if (toRow) {
    const newQty = Number((toRow as { quantity: number }).quantity) + transfer.quantity
    await client
      .from("products")
      .update({ quantity: newQty })
      .eq("id", transfer.productId)
  }

  if (sourceProduct) {
    const { data: fromRow } = await client
      .from("products")
      .select("quantity")
      .eq("id", sourceProduct.id)
      .single()

    if (fromRow) {
      const newQty = Math.max(
        0,
        Number((fromRow as { quantity: number }).quantity) - transfer.quantity
      )
      await client
        .from("products")
        .update({ quantity: newQty })
        .eq("id", sourceProduct.id)
    }
  }

  await syncWarehouseCurrentStock(transfer.toWarehouseId, client)
  await syncWarehouseCurrentStock(transfer.fromWarehouseId, client)
  invalidateCache()
}

export async function updateTransferStatus(
  transferId: number,
  status: TransferStatus,
  userId?: string | null
): Promise<ApiResult<null>> {
  try {
    const patch: Record<string, string> = { status }
    const now = new Date().toISOString()

    if (status === "approved") patch.approved_at = now
    if (status === "delivered") patch.delivered_at = now

    const { data, error } = await resolveDb()
      .from("stock_transfers")
      .update(patch)
      .eq("id", transferId)
      .select("*")
      .single()

    if (error) throw error

    const row = data as StockTransferRow
    const transfer = mapTransfer(row)

    if (status === "delivered") {
      await applyTransferStockUpdate(transfer)
      await insertNotification({
        userId,
        type: "transfer_approved",
        title: "Transfert livré",
        message: `Transfert #${transferId} livré — stocks mis à jour.`,
        metadata: { transferId },
      })
    }

    invalidateCache()
    return { success: true, data: null, message: "Statut transfert mis à jour." }
  } catch (error) {
    logError("updateTransferStatus", error)
    return { success: false, data: null, message: "Mise à jour impossible." }
  }
}

export async function getSmartOrderHistory(
  limit = 20
): Promise<SmartOrderHistoryEntry[]> {
  try {
    const { data, error } = await resolveDb()
      .from("agent_decisions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit)

    if (error) throw error

    const rows = data as {
      id: number
      type: string
      product_id: number | null
      warehouse_id: number | null
      reasoning: string
      confidence: number
      action: string
      executed: boolean
      savings_xaf: number
      transfer_id: number | null
      order_id: number | null
      created_at: string
    }[]

    if (rows.length === 0) return []

    const productIds = [
      ...new Set(rows.map((r) => r.product_id).filter((id): id is number => id != null)),
    ]
    const warehouseIds = [
      ...new Set(
        rows.map((r) => r.warehouse_id).filter((id): id is number => id != null)
      ),
    ]

    const [productsRes, warehousesRes] = await Promise.all([
      productIds.length
        ? resolveDb().from("products").select("id, name").in("id", productIds)
        : Promise.resolve({ data: [] }),
      warehouseIds.length
        ? resolveDb().from("warehouses").select("id, name").in("id", warehouseIds)
        : Promise.resolve({ data: [] }),
    ])

    const productMap = new Map(
      (productsRes.data as { id: number; name: string }[] | null)?.map((p) => [
        p.id,
        p.name,
      ]) ?? []
    )
    const whMap = new Map(
      (warehousesRes.data as { id: number; name: string }[] | null)?.map((w) => [
        w.id,
        w.name,
      ]) ?? []
    )

    return rows.map((row) => ({
      id: row.id,
      type: row.type,
      productId: row.product_id,
      productName: row.product_id ? productMap.get(row.product_id) : undefined,
      warehouseId: row.warehouse_id,
      warehouseName: row.warehouse_id
        ? whMap.get(row.warehouse_id)
        : undefined,
      reasoning: row.reasoning,
      confidence: Number(row.confidence),
      action: row.action,
      executed: row.executed,
      savingsXaf: Number(row.savings_xaf ?? 0),
      transferId: row.transfer_id,
      orderId: row.order_id,
      createdAt: row.created_at,
    }))
  } catch (error) {
    logError("getSmartOrderHistory", error)
    return []
  }
}

export async function hasPendingTransferOrOrder(
  productId: number
): Promise<boolean> {
  const { data: transfers } = await resolveDb()
    .from("stock_transfers")
    .select("id")
    .eq("product_id", productId)
    .in("status", ["pending", "approved", "in_transit"])
    .limit(1)

  if (transfers && transfers.length > 0) return true

  const { data: orders } = await resolveDb()
    .from("purchase_orders")
    .select("id")
    .eq("product_id", productId)
    .eq("status", "pending")
    .limit(1)

  return Boolean(orders && orders.length > 0)
}
