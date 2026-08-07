import { resolveDb, type DbClient } from "@/lib/db-client"
import { supabase } from "@/lib/supabase"
import { USER_MSG, logError } from "@/lib/user-errors"
import { invalidateCache } from "@/lib/cache"
import type {
  ApiResult,
  CommodityPrice,
  OrderCostResult,
  PriceSource,
  PriceTrendResult,
} from "@/types"

interface CommodityPriceRow {
  id: number
  product_id: number
  price_per_unit: number
  currency: string
  source: PriceSource
  recorded_at: string
}

function mapPrice(row: CommodityPriceRow): CommodityPrice {
  return {
    id: row.id,
    productId: row.product_id,
    pricePerUnit: Number(row.price_per_unit),
    currency: row.currency,
    source: row.source,
    recordedAt: row.recorded_at,
  }
}

export async function getCurrentPrice(
  productId: number,
  db?: DbClient
): Promise<CommodityPrice | null> {
  try {
    const { data, error } = await resolveDb(db)
      .from("commodity_prices")
      .select("*")
      .eq("product_id", productId)
      .order("recorded_at", { ascending: false })
      .limit(1)
      .maybeSingle()

    if (error) throw error
    return data ? mapPrice(data as CommodityPriceRow) : null
  } catch (error) {
    console.error("getCurrentPrice error:", error)
    return null
  }
}

export async function updatePrice(
  productId: number,
  pricePerUnit: number,
  source: PriceSource = "manual"
): Promise<ApiResult<CommodityPrice>> {
  try {
    const { data, error } = await supabase
      .from("commodity_prices")
      .insert({
        product_id: productId,
        price_per_unit: pricePerUnit,
        currency: "XAF",
        source,
      })
      .select("*")
      .single()

    if (error) throw error
    invalidateCache()
    return {
      success: true,
      data: mapPrice(data as CommodityPriceRow),
      message: "Prix enregistré.",
    }
  } catch (error) {
    logError("updatePrice", error)
    return { success: false, data: null, message: USER_MSG.save }
  }
}

export async function getPriceHistory(
  productId: number,
  days = 30
): Promise<CommodityPrice[]> {
  try {
    const since = new Date()
    since.setDate(since.getDate() - days)

    const { data, error } = await supabase
      .from("commodity_prices")
      .select("*")
      .eq("product_id", productId)
      .gte("recorded_at", since.toISOString())
      .order("recorded_at", { ascending: true })

    if (error) throw error
    return (data as CommodityPriceRow[]).map(mapPrice)
  } catch (error) {
    console.error("getPriceHistory error:", error)
    return []
  }
}

export async function calculateOrderCost(
  productId: number,
  quantity: number,
  db?: DbClient
): Promise<OrderCostResult> {
  const price = await getCurrentPrice(productId, db)
  const unitCost = price?.pricePerUnit ?? 0
  const currency = price?.currency ?? "XAF"
  return {
    unitCost,
    totalCost: Math.round(unitCost * quantity),
    currency,
  }
}

export function simulatePriceTrend(
  priceHistory: CommodityPrice[]
): PriceTrendResult {
  if (priceHistory.length < 2) {
    return {
      trend: "stable",
      percentageChange: 0,
      recommendation: "Historique de prix insuffisant pour une tendance.",
    }
  }

  const first = priceHistory[0].pricePerUnit
  const last = priceHistory[priceHistory.length - 1].pricePerUnit
  const change = first > 0 ? ((last - first) / first) * 100 : 0
  const rounded = Math.round(change * 10) / 10

  let trend: PriceTrendResult["trend"] = "stable"
  if (change > 5) trend = "hausse"
  else if (change < -5) trend = "baisse"

  const recommendation =
    trend === "hausse"
      ? `Prix en hausse (+${rounded} %). Anticiper les commandes.`
      : trend === "baisse"
        ? `Prix en baisse (${rounded} %). Bon moment pour réapprovisionner.`
        : "Prix stable sur la période."

  return { trend, percentageChange: rounded, recommendation }
}
