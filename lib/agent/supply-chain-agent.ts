"use client"

import { supabase } from "@/lib/supabase"
import {
  analyzeProduct,
  toPredictMovement,
  type ProductData,
} from "@/lib/predict-service"
import { getProducts, getWarehouses, getMovementsSince } from "@/lib/queries"
import { getOrders, createAutoOrder } from "@/lib/order-service"

export type AgentDecisionType =
  | "auto_order"
  | "escalate_alert"
  | "rebalance_stock"
  | "notify_manager"

export interface AgentDecision {
  type: AgentDecisionType
  productId?: number
  warehouseId?: number
  reasoning: string
  confidence: number
  action: string
  executed: boolean
}

interface AgentDecisionRow {
  id: number
  type: AgentDecisionType
  product_id: number | null
  warehouse_id: number | null
  reasoning: string
  confidence: number
  action: string
  executed: boolean
  created_at: string
}

export class SupplyChainAgent {
  private isRunning = false
  private intervalId: ReturnType<typeof setInterval> | null = null
  private lastAnalysis: Date | null = null
  private status: "running" | "idle" | "analyzing" = "idle"

  getStatus(): "running" | "idle" | "analyzing" {
    return this.status
  }

  getLastAnalysis(): Date | null {
    return this.lastAnalysis
  }

  isActive(): boolean {
    return this.isRunning
  }

  private async logDecision(decision: AgentDecision): Promise<void> {
    try {
      await supabase.from("agent_decisions").insert({
        type: decision.type,
        product_id: decision.productId ?? null,
        warehouse_id: decision.warehouseId ?? null,
        reasoning: decision.reasoning,
        confidence: decision.confidence,
        action: decision.action,
        executed: decision.executed,
      })
    } catch {
      // table absente ou RLS
    }
  }

  private async hasPendingOrder(productId: number): Promise<boolean> {
    const orders = await getOrders({ productId, status: "pending" })
    return orders.length > 0
  }

  async analyze(): Promise<AgentDecision[]> {
    this.status = "analyzing"
    const decisions: AgentDecision[] = []

    try {
      const [products, warehouses, movements] = await Promise.all([
        getProducts(),
        getWarehouses(),
        getMovementsSince(90),
      ])

      const whMap = new Map(warehouses.map((w) => [w.id, w]))
      const movementsByProduct = new Map<
        number,
        ReturnType<typeof toPredictMovement>[]
      >()
      for (const m of movements) {
        const list = movementsByProduct.get(m.productId) ?? []
        list.push(toPredictMovement(m))
        movementsByProduct.set(m.productId, list)
      }

      let hausseCount = 0

      for (const product of products) {
        const warehouse = whMap.get(product.warehouseId)
        const data: ProductData = {
          id: product.id,
          name: product.name,
          quantity: product.quantity,
          threshold: product.threshold,
          unit: product.unit,
          movements: movementsByProduct.get(product.id) ?? [],
        }
        const pred = analyzeProduct(
          data,
          warehouse?.name ?? "Entrepôt",
          warehouse?.capacity ?? 1000
        )

        if (pred.trend === "hausse") hausseCount++

        if (
          pred.daysUntilStockout <= 2 &&
          pred.daysUntilStockout !== Infinity &&
          pred.confidenceScore >= 60
        ) {
          const pending = await this.hasPendingOrder(product.id)
          if (!pending) {
            const result = await createAutoOrder(
              product.id,
              product.warehouseId
            )
            const decision: AgentDecision = {
              type: "auto_order",
              productId: product.id,
              warehouseId: product.warehouseId,
              reasoning: `Rupture dans ${pred.daysUntilStockout}j — commande automatique.`,
              confidence: pred.confidenceScore,
              action: result.success
                ? `Commande auto créée pour ${product.name}`
                : result.message,
              executed: result.success,
            }
            decisions.push(decision)
            await this.logDecision(decision)
          }
        }

        if (pred.daysUntilStockout <= 5 && pred.daysUntilStockout !== Infinity) {
          const { data: existing } = await supabase
            .from("alerts")
            .select("id, created_at, urgency")
            .eq("product_id", product.id)
            .eq("resolved", false)
            .limit(1)

          const alert = existing?.[0] as
            | { id: number; created_at: string; urgency: string }
            | undefined
          if (alert) {
            const age =
              Date.now() - new Date(alert.created_at).getTime()
            if (age > 86_400_000 && alert.urgency !== "critique") {
              await supabase.from("alerts").insert({
                product_id: product.id,
                warehouse_id: product.warehouseId,
                message: `[Agent] Escalade critique — ${product.name}`,
                urgency: "critique",
                resolved: false,
              })
              const decision: AgentDecision = {
                type: "escalate_alert",
                productId: product.id,
                warehouseId: product.warehouseId,
                reasoning: "Alerte non résolue > 24h, escalade critique.",
                confidence: 85,
                action: `Escalade alerte ${product.name}`,
                executed: true,
              }
              decisions.push(decision)
              await this.logDecision(decision)
            }
          }
        }
      }

      for (const warehouse of warehouses) {
        const fill =
          warehouse.capacity > 0
            ? (warehouse.currentStock / warehouse.capacity) * 100
            : 0
        if (fill < 15) {
          const whProduct = products.find((p) => p.warehouseId === warehouse.id)
          if (!whProduct) continue
          await supabase.from("alerts").insert({
            product_id: whProduct.id,
            warehouse_id: warehouse.id,
            message: `[Agent] Remplissage critique ${Math.round(fill)}% — ${warehouse.name}`,
            urgency: "critique",
            resolved: false,
          })
          const decision: AgentDecision = {
            type: "notify_manager",
            warehouseId: warehouse.id,
            reasoning: `Taux de remplissage ${Math.round(fill)}% sous 15%.`,
            confidence: 90,
            action: `Notification manager — ${warehouse.name}`,
            executed: true,
          }
          decisions.push(decision)
          await this.logDecision(decision)
        }
      }

      if (products.length > 0 && hausseCount / products.length > 0.3) {
        try {
          const res = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              message:
                "Recommandation globale : plus de 30% des produits en tendance hausse. Synthèse courte.",
            }),
          })
          const json = (await res.json()) as {
            success: boolean
            data?: { response: string }
          }
          if (json.success && json.data?.response) {
            await supabase.from("predictive_alerts").insert({
              message: json.data.response.slice(0, 500),
              severity: "warning",
              source: "agent",
            })
            decisions.push({
              type: "notify_manager",
              reasoning: "Tendance hausse globale > 30% des SKU.",
              confidence: 75,
              action: "Recommandation réseau enregistrée",
              executed: true,
            })
          }
        } catch {
          // API IA indisponible
        }
      }
    } finally {
      this.lastAnalysis = new Date()
      this.status = this.isRunning ? "running" : "idle"
    }

    return decisions
  }

  start(intervalMinutes = 5): void {
    if (this.isRunning) return
    this.isRunning = true
    this.status = "running"
    void this.analyze()
    this.intervalId = setInterval(
      () => void this.analyze(),
      intervalMinutes * 60 * 1000
    )
  }

  stop(): void {
    if (this.intervalId) clearInterval(this.intervalId)
    this.intervalId = null
    this.isRunning = false
    this.status = "idle"
  }

  async getLastDecisions(limit = 10): Promise<AgentDecision[]> {
    try {
      const { data, error } = await supabase
        .from("agent_decisions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit)

      if (error || !data) return []
      return (data as AgentDecisionRow[]).map((row) => ({
        type: row.type,
        productId: row.product_id ?? undefined,
        warehouseId: row.warehouse_id ?? undefined,
        reasoning: row.reasoning,
        confidence: Number(row.confidence),
        action: row.action,
        executed: row.executed,
      }))
    } catch {
      return []
    }
  }
}

let agentSingleton: SupplyChainAgent | null = null

export function getSupplyChainAgent(): SupplyChainAgent {
  if (!agentSingleton) agentSingleton = new SupplyChainAgent()
  return agentSingleton
}
