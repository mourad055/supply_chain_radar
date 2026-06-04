/**
 * Service de prédiction algorithmique pur (offline, sans IA ni réseau).
 */

export interface Movement {
  type: "in" | "out"
  quantity: number
  created_at: string
}

export interface ProductData {
  id: number
  name: string
  quantity: number
  threshold: number
  unit: string
  movements: Movement[]
}

export type Trend = "hausse" | "stable" | "baisse"
export type UrgencyLevel = "critique" | "warning" | "normal"

export interface PredictResult {
  productId: number
  productName: string
  warehouseName: string
  dailyConsumption: number
  daysUntilStockout: number
  fillRate: number
  confidenceScore: number
  trend: Trend
  recommendation: string
  reorderQuantity: number
  urgencyLevel: UrgencyLevel
  lastUpdated: string
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}

function parseDate(iso: string): Date {
  return new Date(iso)
}

function daysAgo(date: Date, days: number): Date {
  const d = new Date(date)
  d.setDate(d.getDate() - days)
  d.setHours(0, 0, 0, 0)
  return d
}

function filterOutMovementsSince(
  movements: Movement[],
  days: number
): Movement[] {
  const cutoff = daysAgo(new Date(), days)
  return movements.filter(
    (m) => m.type === "out" && parseDate(m.created_at) >= cutoff
  )
}

/** Consommation journalière moyenne (sorties / jours actifs, 30 derniers jours). */
export function calculateDailyConsumption(movements: Movement[]): number {
  const outs = filterOutMovementsSince(movements, 30)
  if (outs.length === 0) return 0

  const totalOut = outs.reduce((sum, m) => sum + m.quantity, 0)
  const activeDays = new Set(
    outs.map((m) => parseDate(m.created_at).toISOString().slice(0, 10))
  ).size

  if (activeDays === 0) return 0
  return round2(totalOut / activeDays)
}

/** Jours entiers avant rupture de stock. */
export function predictDaysUntilStockout(
  currentStock: number,
  dailyConsumption: number
): number {
  if (dailyConsumption <= 0) return Infinity
  return Math.floor(currentStock / dailyConsumption)
}

/** Taux de remplissage (0–100 %). */
export function calculateFillRate(
  currentStock: number,
  capacity: number
): number {
  if (capacity <= 0) return 0
  const rate = (currentStock / capacity) * 100
  return Math.min(100, Math.max(0, Math.round(rate * 10) / 10))
}

/** Score de confiance basé sur le volume et la couverture temporelle des mouvements. */
export function calculateConfidenceScore(movements: Movement[]): number {
  const count = movements.length
  let score: number
  if (count === 0) score = 10
  else if (count <= 5) score = 40
  else if (count <= 14) score = 65
  else if (count <= 29) score = 80
  else score = 95

  const distinctDays = new Set(
    movements.map((m) => parseDate(m.created_at).toISOString().slice(0, 10))
  ).size
  if (distinctDays > 20) score = Math.min(100, score + 5)

  return score
}

/** Tendance de consommation sur 14 jours (semaine récente vs semaine précédente). */
export function determineTrend(movements: Movement[]): Trend {
  const now = new Date()
  const start14 = daysAgo(now, 14)
  const start7 = daysAgo(now, 7)

  const outs = movements.filter(
    (m) =>
      m.type === "out" &&
      parseDate(m.created_at) >= start14 &&
      parseDate(m.created_at) <= now
  )

  let week1 = 0
  let week2 = 0
  for (const m of outs) {
    const d = parseDate(m.created_at)
    if (d >= start14 && d < start7) week1 += m.quantity
    else if (d >= start7) week2 += m.quantity
  }

  if (week1 === 0 && week2 === 0) return "stable"
  if (week2 > week1 * 1.15) return "hausse"
  if (week2 < week1 * 0.85) return "baisse"
  return "stable"
}

export function generateRecommendation(
  daysUntilStockout: number,
  threshold: number,
  currentStock: number,
  trend: Trend,
  productName: string
): string {
  const n =
    daysUntilStockout === Infinity ? "∞" : String(daysUntilStockout)

  if (daysUntilStockout <= 3) {
    return `⚠️ URGENT : Commander ${productName} immédiatement. Rupture dans ${n} jours. Quantité suggérée : ${threshold * 3} unités.`
  }
  if (daysUntilStockout <= 7) {
    return `Commander ${productName} dans les 48h. Stock pour ${n} jours. Tendance : ${trend}.`
  }
  if (daysUntilStockout <= 14) {
    return `Planifier réapprovisionnement ${productName} cette semaine. ${n} jours de stock restants.`
  }
  return `Stock ${productName} satisfaisant (${currentStock} unités). Prochain réapprovisionnement dans ${n} jours.`
}

export function calculateReorderQuantity(
  dailyConsumption: number,
  threshold: number,
  currentStock: number,
  leadTimeDays = 7
): number {
  const raw =
    dailyConsumption * (leadTimeDays + 14) + threshold - currentStock
  return Math.max(Math.ceil(raw), threshold)
}

function resolveUrgency(daysUntilStockout: number): UrgencyLevel {
  if (daysUntilStockout <= 3) return "critique"
  if (daysUntilStockout <= 10) return "warning"
  return "normal"
}

export function analyzeProduct(
  product: ProductData,
  warehouseName: string,
  warehouseCapacity: number
): PredictResult {
  const dailyConsumption = calculateDailyConsumption(product.movements)
  const daysUntilStockout = predictDaysUntilStockout(
    product.quantity,
    dailyConsumption
  )
  const fillRate = calculateFillRate(product.quantity, warehouseCapacity)
  const confidenceScore = calculateConfidenceScore(product.movements)
  const trend = determineTrend(product.movements)
  const reorderQuantity = calculateReorderQuantity(
    dailyConsumption,
    product.threshold,
    product.quantity
  )

  return {
    productId: product.id,
    productName: product.name,
    warehouseName,
    dailyConsumption,
    daysUntilStockout,
    fillRate,
    confidenceScore,
    trend,
    recommendation: generateRecommendation(
      daysUntilStockout,
      product.threshold,
      product.quantity,
      trend,
      product.name
    ),
    reorderQuantity,
    urgencyLevel: resolveUrgency(daysUntilStockout),
    lastUpdated: new Date().toISOString(),
  }
}

/** Convertit un mouvement Supabase (camelCase) vers le format du service. */
export function toPredictMovement(m: {
  type: "in" | "out"
  quantity: number
  createdAt: string
}): Movement {
  return {
    type: m.type,
    quantity: m.quantity,
    created_at: m.createdAt,
  }
}
