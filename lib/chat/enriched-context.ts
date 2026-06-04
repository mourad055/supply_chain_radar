import { createServerSupabase } from "@/lib/supabase-server"
import {
  analyzeProduct,
  toPredictMovement,
  type ProductData,
  type PredictResult,
} from "@/lib/predict-service"

export interface EnrichedChatContext {
  warehouseCount: number
  criticalWarehouseCount: number
  alertsByUrgency: { critique: number; moyenne: number; faible: number }
  pendingOrdersCount: number
  fillRate: number
  productCount: number
  topCritical: PredictResult[]
  pendingOrderLines: string
  promptBlock: string
}

export async function buildEnrichedChatContext(): Promise<EnrichedChatContext> {
  const supabase = await createServerSupabase()

  const [whRes, alertsRes, productsRes, movementsRes, ordersRes] =
    await Promise.all([
      supabase.from("warehouses").select("id, name, status, capacity, current_stock"),
      supabase.from("alerts").select("urgency").eq("resolved", false),
      supabase.from("products").select("*"),
      supabase
        .from("stock_movements")
        .select("product_id, type, quantity, created_at")
        .gte("created_at", new Date(Date.now() - 90 * 86_400_000).toISOString()),
      supabase
        .from("purchase_orders")
        .select("order_number, product_id, status, created_at")
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(3),
    ])

  const warehouses = whRes.data ?? []
  const alerts = (alertsRes.data ?? []) as { urgency: string }[]
  const products = productsRes.data ?? []
  const movements = movementsRes.data ?? []
  const pendingOrders = ordersRes.data ?? []

  const whMap = new Map(
    (warehouses as { id: number; name: string }[]).map((w) => [w.id, w.name])
  )

  const movementsByProduct = new Map<
    number,
    ReturnType<typeof toPredictMovement>[]
  >()
  for (const m of movements as {
    product_id: number
    type: "in" | "out"
    quantity: number
    created_at: string
  }[]) {
    const list = movementsByProduct.get(m.product_id) ?? []
    list.push({
      type: m.type,
      quantity: m.quantity,
      created_at: m.created_at,
    })
    movementsByProduct.set(m.product_id, list)
  }

  const allPredictions = (products as {
    id: number
    name: string
    quantity: number
    threshold: number
    unit: string
    warehouse_id: number
  }[]).map((p) => {
    const data: ProductData = {
      id: p.id,
      name: p.name,
      quantity: p.quantity,
      threshold: p.threshold,
      unit: p.unit,
      movements: movementsByProduct.get(p.id) ?? [],
    }
    return analyzeProduct(
      data,
      whMap.get(p.warehouse_id) ?? "Entrepôt",
      1000
    )
  })

  const topCritical = allPredictions
    .filter((p) => p.daysUntilStockout !== Infinity && p.daysUntilStockout <= 7)
    .sort((a, b) => a.daysUntilStockout - b.daysUntilStockout)
    .slice(0, 3)

  const alertsByUrgency = {
    critique: alerts.filter((a) => a.urgency === "critique").length,
    moyenne: alerts.filter((a) => a.urgency === "moyenne").length,
    faible: alerts.filter((a) => a.urgency === "faible").length,
  }

  const totalCapacity = (warehouses as { capacity?: number }[]).reduce(
    (s, w) => s + (w.capacity ?? 0),
    0
  )
  const totalStock = (warehouses as { current_stock?: number }[]).reduce(
    (s, w) => s + (w.current_stock ?? 0),
    0
  )
  const fillRate =
    totalCapacity > 0 ? Math.round((totalStock / totalCapacity) * 100) : 0

  const ruptureList =
    topCritical.length > 0
      ? topCritical
          .map(
            (p) =>
              `${p.productName} (${p.warehouseName}, ~${p.daysUntilStockout}j)`
          )
          .join(", ")
      : "aucun"

  const productNames = new Map(
    (products as { id: number; name: string }[]).map((p) => [p.id, p.name])
  )
  const pendingOrderLines =
    pendingOrders.length > 0
      ? (pendingOrders as { order_number: string; product_id: number }[])
          .map(
            (o) =>
              `${o.order_number} — ${productNames.get(o.product_id) ?? "Produit"}`
          )
          .join("; ")
      : "aucune"

  const promptBlock = `=== ÉTAT ACTUEL DU SYSTÈME ===
Entrepôts : ${warehouses.length} sites (${(warehouses as { status: string }[]).filter((w) => w.status === "critical").length} en statut critique)
Alertes non résolues : ${alerts.length} (critique: ${alertsByUrgency.critique}, moyenne: ${alertsByUrgency.moyenne}, faible: ${alertsByUrgency.faible})
Produits en rupture imminente (≤7j) : ${ruptureList}
Commandes en attente : ${pendingOrders.length} — ${pendingOrderLines}
Taux de remplissage global : ${fillRate}%
Produits suivis : ${products.length}

=== CAPACITÉS ===
Tu peux analyser, prédire, conseiller sur :
- Gestion des stocks et ruptures
- Réapprovisionnement et fournisseurs
- Optimisation logistique
- Interprétation des métriques`

  return {
    warehouseCount: warehouses.length,
    criticalWarehouseCount: (warehouses as { status: string }[]).filter(
      (w) => w.status === "critical"
    ).length,
    alertsByUrgency,
    pendingOrdersCount: pendingOrders.length,
    fillRate,
    productCount: products.length,
    topCritical,
    pendingOrderLines,
    promptBlock,
  }
}

export function appendIntentionTags(
  userMessage: string,
  aiResponse: string,
  topCritical: PredictResult[]
): string {
  const lower = userMessage.toLowerCase()
  let extra = ""

  if (/commander|commande/.test(lower)) {
    const product =
      topCritical[0]?.productName ??
      extractProductName(userMessage) ??
      "produit"
    const qty = topCritical[0]?.reorderQuantity ?? 50
    extra += `\n\n[ACTION:ORDER:${product}:${qty}]`
  }
  if (/rapport/.test(lower)) {
    extra += "\n\n[ACTION:REPORT]"
  }

  return aiResponse + extra
}

function extractProductName(message: string): string | null {
  const match = message.match(/commander\s+(.+?)(?:\s+\d|$)/i)
  return match?.[1]?.trim() ?? null
}
