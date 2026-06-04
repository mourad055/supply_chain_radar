"use client"

import { useState } from "react"
import toast from "react-hot-toast"
import { supabase } from "@/lib/supabase"
import { getSupplyChainAgent } from "@/lib/agent/supply-chain-agent"
import { fetchSmartDecision } from "@/lib/smart-order-client"
import { SmartDecisionCard } from "@/components/orders/smart-decision-card"
import { useAuth } from "@/lib/hooks/useAuth"
import { useProducts, useWarehouses } from "@/lib/hooks/useSupabase"
import type { SmartOrderDecision } from "@/types"

export function StockSimulator() {
  const { profile } = useAuth()
  const { data: warehouses } = useWarehouses()
  const { data: products } = useProducts()
  const [open, setOpen] = useState(false)
  const [warehouseId, setWarehouseId] = useState<number | "">("")
  const [productId, setProductId] = useState<number | "">("")
  const [stockLevel, setStockLevel] = useState(0)
  const [loading, setLoading] = useState(false)
  const [decision, setDecision] = useState<SmartOrderDecision | null>(null)

  const isAdmin = profile?.role === "admin"
  const showFab =
    isAdmin &&
    (process.env.NODE_ENV === "development" ||
      process.env.NEXT_PUBLIC_ENABLE_SIMULATOR === "true")

  if (!showFab) return null

  const warehouseProducts = products.filter(
    (p) => p.warehouseId === Number(warehouseId)
  )

  async function triggerCrisis() {
    if (!productId || !warehouseId) return
    setLoading(true)
    setDecision(null)
    try {
      const product = products.find((p) => p.id === Number(productId))
      if (!product) return

      await supabase
        .from("products")
        .update({ quantity: stockLevel })
        .eq("id", productId)

      await supabase.from("alerts").insert({
        product_id: productId,
        warehouse_id: warehouseId,
        message: `[Simulation] Stock critique — ${product.name}`,
        urgency: "critique",
        resolved: false,
      })

      toast.loading("Crise simulée ! L'agent analyse…", { id: "crisis" })

      const agent = getSupplyChainAgent()
      void agent.analyze()

      await new Promise((r) => setTimeout(r, 2000))

      const result = await fetchSmartDecision(
        Number(productId),
        Number(warehouseId)
      )
      setDecision(result)
      toast.success("Analyse terminée.", { id: "crisis" })
    } catch {
      toast.error("Échec de la simulation.", { id: "crisis" })
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-24 left-4 z-40 rounded-full bg-amber-500 px-4 py-2 text-sm font-semibold text-white shadow-lg hover:bg-amber-600 lg:bottom-6"
      >
        🎮 Simuler une crise
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-xl dark:bg-gray-900">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Simulateur de crise logistique
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Réservé admin — démo hackathon
            </p>

            <div className="mt-4 space-y-3">
              <label className="block text-sm">
                Entrepôt
                <select
                  className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
                  value={warehouseId}
                  onChange={(e) => {
                    setWarehouseId(Number(e.target.value) || "")
                    setProductId("")
                  }}
                >
                  <option value="">Choisir…</option>
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm">
                Produit
                <select
                  className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
                  value={productId}
                  onChange={(e) => {
                    const id = Number(e.target.value)
                    setProductId(id || "")
                    const p = products.find((x) => x.id === id)
                    if (p) setStockLevel(Math.floor(p.threshold * 0.5))
                  }}
                  disabled={!warehouseId}
                >
                  <option value="">Choisir…</option>
                  {warehouseProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (stock: {p.quantity})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm">
                Niveau de stock : {stockLevel}
                <input
                  type="range"
                  min={0}
                  max={
                    products.find((p) => p.id === Number(productId))
                      ?.threshold ?? 100
                  }
                  value={stockLevel}
                  onChange={(e) => setStockLevel(Number(e.target.value))}
                  className="mt-2 w-full"
                />
              </label>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                disabled={loading || !productId}
                onClick={() => void triggerCrisis()}
                className="flex-1 rounded-lg bg-red-600 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {loading ? "En cours…" : "Déclencher la crise"}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg px-4 py-2 text-sm text-gray-500 hover:bg-gray-100"
              >
                Fermer
              </button>
            </div>

            {decision ? (
              <div className="mt-4">
                <SmartDecisionCard
                  decision={decision}
                  enableCountdown={false}
                  onExecute={(r) =>
                    r.success
                      ? toast.success(r.message)
                      : toast.error(r.message)
                  }
                />
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  )
}
