"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import {
  Package,
  TrendingUp,
  TrendingDown,
  Minus,
  Sparkles,
  Loader2,
} from "lucide-react"
import { DataTable, type DataTableColumn } from "@/components/shared/data-table"
import { SidePanel } from "@/components/shared/side-panel"
import { QuickOrderModal } from "@/components/orders/quick-order-modal"
import { useProducts, useWarehouses } from "@/lib/hooks/useSupabase"
import { usePredictService } from "@/lib/hooks/usePredictService"
import type { Product } from "@/types"
import type { PredictResult } from "@/lib/predict-service"
import { cn } from "@/lib/utils"

function TrendIcon({ trend }: { trend: PredictResult["trend"] }) {
  if (trend === "hausse")
    return <TrendingUp className="h-4 w-4 text-primary" />
  if (trend === "baisse")
    return <TrendingDown className="h-4 w-4 text-danger" />
  return <Minus className="h-4 w-4 text-muted-foreground" />
}

function daysColor(days: number): string {
  if (days <= 3) return "text-danger font-semibold"
  if (days <= 10) return "text-warning font-medium"
  return "text-primary"
}

export default function ProductsPage() {
  const { data: products, loading: productsLoading } = useProducts()
  const { data: warehouses } = useWarehouses()
  const { predictions, loading: predLoading, getProductPrediction } =
    usePredictService()

  const [warehouseFilter, setWarehouseFilter] = useState<string>("all")
  const [panelProduct, setPanelProduct] = useState<Product | null>(null)
  const [orderPrediction, setOrderPrediction] = useState<PredictResult | null>(
    null
  )

  const predictionMap = useMemo(
    () => new Map(predictions.map((p) => [p.productId, p])),
    [predictions]
  )

  const filtered = useMemo(() => {
    if (warehouseFilter === "all") return products
    return products.filter(
      (p) => p.warehouseId === Number(warehouseFilter)
    )
  }, [products, warehouseFilter])

  const columns: DataTableColumn<Product>[] = [
    {
      key: "name",
      header: "Produit",
      cell: (row) => (
        <Link
          href={`/products/${row.id}`}
          className="font-medium text-primary hover:underline"
          onClick={(e) => e.stopPropagation()}
        >
          {row.name}
        </Link>
      ),
    },
    {
      key: "warehouse",
      header: "Entrepôt",
      hideBelow: "md",
      cell: (row) => row.warehouseName ?? `#${row.warehouseId}`,
    },
    {
      key: "stock",
      header: "Stock",
      cell: (row) => `${row.quantity} ${row.unit}`,
    },
    {
      key: "threshold",
      header: "Seuil",
      hideBelow: "md",
      cell: (row) => row.threshold,
    },
    {
      key: "days",
      header: "Jours restants",
      cell: (row) => {
        const p = predictionMap.get(row.id)
        const days = p?.daysUntilStockout ?? Infinity
        const label = days === Infinity ? "∞" : String(days)
        return <span className={daysColor(days)}>{label}</span>
      },
    },
    {
      key: "trend",
      header: "Tendance",
      cell: (row) => {
        const p = predictionMap.get(row.id)
        return p ? <TrendIcon trend={p.trend} /> : "—"
      },
    },
    {
      key: "actions",
      header: "Actions",
      cell: (row) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            setPanelProduct(row)
          }}
          className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-700"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Analyser
        </button>
      ),
    },
  ]

  const panelPrediction = panelProduct
    ? getProductPrediction(panelProduct.id)
    : undefined

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 dark:bg-primary/15">
            <Package className="h-6 w-6 text-primary" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-foreground sm:text-2xl text-foreground">
              Produits
            </h1>
            <p className="text-sm text-muted-foreground">
              {products.length} produit{products.length !== 1 ? "s" : ""} — prédictions offline
            </p>
          </div>
        </div>
        {(productsLoading || predLoading) && (
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setWarehouseFilter("all")}
          className={cn(
            "rounded-lg px-3 py-1.5 text-sm font-medium",
            warehouseFilter === "all"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted"
          )}
        >
          Tous
        </button>
        {warehouses.map((w) => (
          <button
            key={w.id}
            type="button"
            onClick={() => setWarehouseFilter(String(w.id))}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium",
              warehouseFilter === String(w.id)
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted"
            )}
          >
            {w.name}
          </button>
        ))}
      </div>

      <DataTable
        title="Catalogue produits"
        count={filtered.length}
        columns={columns}
        data={filtered}
        loading={productsLoading}
        searchable
        searchPlaceholder="Rechercher un produit…"
        searchFilter={(row, q) =>
          row.name.toLowerCase().includes(q) ||
          (row.warehouseName ?? "").toLowerCase().includes(q)
        }
        onRowClick={(row) => setPanelProduct(row)}
        getRowKey={(row) => row.id}
        emptyMessage="Aucun produit."
      />

      <SidePanel
        isOpen={panelProduct !== null}
        onClose={() => setPanelProduct(null)}
        title="Analyse PredictService"
      >
        {panelProduct && panelPrediction ? (
          <div className="space-y-4 text-sm">
            <p className="font-semibold text-foreground">
              {panelProduct.name}
            </p>
            <p>
              Rupture estimée :{" "}
              <strong>
                {panelPrediction.daysUntilStockout === Infinity
                  ? "∞"
                  : `${panelPrediction.daysUntilStockout} jours`}
              </strong>
            </p>
            <p>Consommation : {panelPrediction.dailyConsumption} / jour</p>
            <p>Confiance : {panelPrediction.confidenceScore}%</p>
            <p className="rounded-lg bg-accent/10 p-3 text-foreground dark:bg-accent/10">
              {panelPrediction.recommendation}
            </p>
            {panelPrediction.urgencyLevel !== "normal" ? (
              <button
                type="button"
                onClick={() => {
                  setOrderPrediction(panelPrediction)
                  setPanelProduct(null)
                }}
                className="w-full rounded-lg bg-danger py-2.5 font-medium text-background"
              >
                Commander
              </button>
            ) : null}
            <Link
              href={`/products/${panelProduct.id}`}
              className="block text-center text-primary hover:underline"
            >
              Voir la fiche produit
            </Link>
          </div>
        ) : (
          <p className="text-muted-foreground">Calcul en cours…</p>
        )}
      </SidePanel>

      {orderPrediction ? (
        <QuickOrderModal
          open
          onOpenChange={(o) => !o && setOrderPrediction(null)}
          productId={orderPrediction.productId}
          productName={orderPrediction.productName}
          warehouseName={orderPrediction.warehouseName}
          suggestedQuantity={orderPrediction.reorderQuantity}
          prediction={orderPrediction}
        />
      ) : null}
    </div>
  )
}
