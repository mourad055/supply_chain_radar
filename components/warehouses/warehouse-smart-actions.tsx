"use client"

import { useCallback, useEffect, useState } from "react"
import { Loader2, Sparkles } from "lucide-react"
import toast from "react-hot-toast"
import { SmartDecisionCard } from "@/components/orders/smart-decision-card"
import { TransferTimeline } from "@/components/orders/transfer-timeline"
import { SidePanel } from "@/components/shared/side-panel"
import { fetchSmartDecision } from "@/lib/smart-order-client"
import { getTransfersForWarehouse } from "@/lib/smart-order-service"
import { supabase } from "@/lib/supabase"
import type { Product, SmartOrderDecision, StockTransfer } from "@/types"

interface WarehouseSmartActionsProps {
  warehouseId: number
  products: Product[]
}

function productStatus(p: Product) {
  if (p.quantity <= p.threshold) return "critical"
  if (p.quantity <= p.threshold * 1.5) return "warning"
  return "ok"
}

export function WarehouseSmartActions({
  warehouseId,
  products,
}: WarehouseSmartActionsProps) {
  const [transfers, setTransfers] = useState<StockTransfer[]>([])
  const [loadingId, setLoadingId] = useState<number | null>(null)
  const [panelOpen, setPanelOpen] = useState(false)
  const [decision, setDecision] = useState<SmartOrderDecision | null>(null)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)

  const criticalProducts = products.filter(
    (p) => productStatus(p) !== "ok"
  )

  const refreshTransfers = useCallback(async () => {
    const rows = await getTransfersForWarehouse(warehouseId)
    setTransfers(rows)
  }, [warehouseId])

  useEffect(() => {
    let cancelled = false
    getTransfersForWarehouse(warehouseId).then((rows) => {
      if (!cancelled) setTransfers(rows)
    })
    return () => {
      cancelled = true
    }
  }, [warehouseId])

  useEffect(() => {
    const channel = supabase
      .channel(`transfers_${warehouseId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "stock_transfers",
        },
        () => {
          void refreshTransfers()
        }
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [warehouseId, refreshTransfers])

  async function analyzeProductRow(product: Product) {
    setLoadingId(product.id)
    setSelectedProduct(product)
    try {
      const result = await fetchSmartDecision(product.id, warehouseId)
      if (!result) {
        toast.error("Analyse indisponible.")
        return
      }
      setDecision(result)
      setPanelOpen(true)
    } finally {
      setLoadingId(null)
    }
  }

  const activeTransfers = transfers.filter(
    (t) => t.status !== "delivered" && t.status !== "cancelled"
  )

  return (
    <>
      <section className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <h3 className="text-base font-semibold text-foreground">
          Actions intelligentes
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Analyse transfert interne vs commande fournisseur (priorité transfert).
        </p>
        {criticalProducts.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Aucun produit en alerte sur cet entrepôt.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {criticalProducts.map((p) => (
              <li
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2"
              >
                <span className="text-sm font-medium">{p.name}</span>
                <button
                  type="button"
                  disabled={loadingId === p.id}
                  onClick={() => void analyzeProductRow(p)}
                  className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  {loadingId === p.id ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Sparkles className="h-3 w-3" />
                  )}
                  Analyser & Commander
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {activeTransfers.length > 0 ? (
        <section className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <h3 className="text-base font-semibold text-foreground">
            Transferts en cours
          </h3>
          <div className="mt-3 space-y-3">
            {activeTransfers.map((t) => (
              <TransferTimeline key={t.id} transfer={t} compact />
            ))}
          </div>
        </section>
      ) : null}

      <SidePanel
        isOpen={panelOpen}
        onClose={() => {
          setPanelOpen(false)
          setDecision(null)
        }}
        title={
          selectedProduct
            ? `Décision IA — ${selectedProduct.name}`
            : "Décision IA"
        }
      >
        {decision ? (
          <SmartDecisionCard
            decision={decision}
            enableCountdown={decision.autoExecute}
            onDismiss={() => setPanelOpen(false)}
            onExecute={(r) => {
              if (r.success) {
                toast.success(r.message)
                setPanelOpen(false)
                void refreshTransfers()
              } else toast.error(r.message)
            }}
          />
        ) : null}
      </SidePanel>
    </>
  )
}
