"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import dynamic from "next/dynamic"
import { motion } from "framer-motion"
import {
  ArrowLeft,
  TrendingUp,
  TrendingDown,
  Minus,
  Lightbulb,
  Loader2,
} from "lucide-react"
import toast from "react-hot-toast"
import { Input } from "@/components/ui/input"
import { QuickOrderModal } from "@/components/orders/quick-order-modal"
import { PredictionComparison } from "@/components/products/prediction-comparison"
import {
  analyzeProduct,
  toPredictMovement,
  type ProductData,
} from "@/lib/predict-service"
import {
  getCurrentPrice,
  getPriceHistory,
  simulatePriceTrend,
  updatePrice,
} from "@/lib/dapi-service"
import { getProductById, getMovementsByProduct } from "@/lib/queries"
import { USER_MSG } from "@/lib/user-errors"
import { useAuth } from "@/lib/hooks/useAuth"
import type { CommodityPrice, Product, StockMovement } from "@/types"
import { cn } from "@/lib/utils"

const StockChart = dynamic(
  () =>
    import("@/components/dashboard/stock-chart").then((m) => m.StockChart),
  { ssr: false, loading: () => (
    <div className="h-48 animate-pulse rounded-xl bg-muted" />
  ) }
)

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>()
  const productId = Number(params.id)
  const { profile } = useAuth()
  const canManage =
    profile?.role === "admin" || profile?.role === "manager"

  const [product, setProduct] = useState<Product | null>(null)
  const [movements, setMovements] = useState<StockMovement[]>([])
  const [loading, setLoading] = useState(true)
  const [price, setPrice] = useState<CommodityPrice | null>(null)
  const [priceHistory, setPriceHistory] = useState<CommodityPrice[]>([])
  const [newPrice, setNewPrice] = useState("")
  const [orderOpen, setOrderOpen] = useState(false)
  const [movementFilter, setMovementFilter] = useState<"all" | "in" | "out">(
    "all"
  )

  const load = useCallback(() => {
    return Promise.all([
      getProductById(productId),
      getMovementsByProduct(productId, 200),
      getCurrentPrice(productId),
      getPriceHistory(productId, 30),
    ])
      .then(([p, m, current, history]) => {
        setProduct(p)
        setMovements(m)
        setPrice(current)
        setPriceHistory(history)
      })
      .finally(() => setLoading(false))
  }, [productId])

  useEffect(() => {
    let cancelled = false
    load().then(() => {
      if (cancelled) return
    })
    return () => {
      cancelled = true
    }
  }, [load])

  const prediction = useMemo(() => {
    if (!product) return null
    const data: ProductData = {
      id: product.id,
      name: product.name,
      quantity: product.quantity,
      threshold: product.threshold,
      unit: product.unit,
      movements: movements.map(toPredictMovement),
    }
    return analyzeProduct(
      data,
      product.warehouseName ?? "Entrepôt",
      product.quantity * 3
    )
  }, [product, movements])

  const priceTrend = useMemo(
    () => simulatePriceTrend(priceHistory),
    [priceHistory]
  )

  const filteredMovements = useMemo(() => {
    if (movementFilter === "all") return movements
    return movements.filter((m) => m.type === movementFilter)
  }, [movements, movementFilter])

  async function handleUpdatePrice() {
    const val = Number(newPrice)
    if (!val || val <= 0) {
      toast.error("Prix invalide.")
      return
    }
    const res = await updatePrice(productId, val, "manual")
    if (res.success) {
      toast.success("Prix mis à jour.")
      setNewPrice("")
      load()
    } else {
      toast.error(USER_MSG.save)
    }
  }

  if (loading || !product) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  const days =
    prediction?.daysUntilStockout === Infinity
      ? "∞"
      : String(prediction?.daysUntilStockout ?? "—")

  const urgencyColor =
    prediction?.urgencyLevel === "critique"
      ? "text-danger"
      : prediction?.urgencyLevel === "warning"
        ? "text-warning"
        : "text-primary"

  return (
    <div className="space-y-6">
      <Link
        href="/products"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour aux produits
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl text-foreground">
            {product.name}
          </h1>
          <p className="text-sm text-muted-foreground">
            {product.quantity} {product.unit} — seuil {product.threshold}
          </p>
          <span className="mt-2 inline-block rounded-full bg-primary/10 px-2.5 py-0.5 text-xs text-primary">
            {product.warehouseName ?? `Entrepôt #${product.warehouseId}`}
          </span>
        </div>
        {prediction ? (
          <button
            type="button"
            onClick={() => setOrderOpen(true)}
            className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Commander maintenant
          </button>
        ) : null}
      </header>

      {prediction ? (
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
          {[
            { label: "Jours avant rupture", value: days, color: urgencyColor },
            {
              label: "Consommation / jour",
              value: `${prediction.dailyConsumption}`,
              color: "text-foreground",
            },
            {
              label: "Remplissage",
              value: `${prediction.fillRate}%`,
              color: "text-foreground",
            },
            {
              label: "Confiance",
              value: `${prediction.confidenceScore}%`,
              color: "text-foreground",
            },
          ].map((m, i) => (
            <motion.div
              key={m.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className="rounded-xl bg-card p-4 ring-1 ring-border dark:bg-card dark:ring-border"
            >
              <p className="text-xs text-muted-foreground">{m.label}</p>
              <p className={cn("mt-1 text-2xl font-bold", m.color)}>{m.value}</p>
            </motion.div>
          ))}
        </section>
      ) : null}

      {prediction ? (
        <div className="flex items-center gap-2 text-sm">
          Tendance :
          {prediction.trend === "hausse" ? (
            <TrendingUp className="h-4 w-4 text-primary" />
          ) : prediction.trend === "baisse" ? (
            <TrendingDown className="h-4 w-4 text-danger" />
          ) : (
            <Minus className="h-4 w-4 text-muted-foreground" />
          )}
          <span className="capitalize">{prediction.trend}</span>
        </div>
      ) : null}

      {prediction ? (
        <PredictionComparison
          prediction={prediction}
          currentStock={product.quantity}
          threshold={product.threshold}
          capacity={product.quantity * 3}
          movements={movements.map(toPredictMovement)}
        />
      ) : null}

      {prediction ? (
        <div className="flex gap-3 rounded-xl bg-accent/10 p-4 dark:bg-accent/10">
          <Lightbulb className="h-5 w-5 shrink-0 text-accent" />
          <p className="text-sm text-foreground dark:text-muted-foreground">
            {prediction.recommendation}
          </p>
        </div>
      ) : null}

      <section className="rounded-xl bg-card p-4 ring-1 ring-border sm:p-6 dark:bg-card dark:ring-border">
        <h3 className="text-base font-semibold">Prix DAPI (XAF)</h3>
        <p className="mt-2 text-2xl font-bold">
          {price
            ? `${price.pricePerUnit.toLocaleString("fr-FR")} ${price.currency}`
            : "Non renseigné"}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">{priceTrend.recommendation}</p>
        {canManage ? (
          <div className="mt-3 flex gap-2">
            <Input
              type="number"
              placeholder="Nouveau prix XAF"
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
            />
            <button
              type="button"
              onClick={handleUpdatePrice}
              className="shrink-0 rounded-lg bg-foreground px-4 py-2 text-sm text-background"
            >
              Mettre à jour
            </button>
          </div>
        ) : null}
      </section>

      <section className="rounded-xl bg-card p-4 ring-1 ring-border sm:p-6 dark:bg-card dark:ring-border">
        <h3 className="mb-4 text-base font-semibold">Évolution du stock</h3>
        <StockChart warehouseId={product.warehouseId} />
      </section>

      <section className="rounded-xl bg-card p-4 ring-1 ring-border dark:bg-card dark:ring-border">
        <div className="mb-4 flex flex-wrap gap-2">
          <h3 className="text-base font-semibold">Historique mouvements</h3>
          {(["all", "in", "out"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setMovementFilter(f)}
              className={cn(
                "rounded-lg px-2 py-1 text-xs",
                movementFilter === f
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              )}
            >
              {f === "all" ? "Tous" : f === "in" ? "Entrées" : "Sorties"}
            </button>
          ))}
        </div>
        <div className="max-h-80 space-y-2 overflow-y-auto">
          {filteredMovements.map((m) => (
            <div
              key={m.id}
              className="flex justify-between rounded-lg border border-border px-3 py-2 text-sm dark:border-border"
            >
              <span>
                {m.type === "in" ? "+" : "-"}
                {m.quantity} {product.unit}
                {m.note ? ` — ${m.note}` : ""}
              </span>
              <span className="text-xs text-muted-foreground">
                {new Date(m.createdAt).toLocaleString("fr-FR")}
              </span>
            </div>
          ))}
        </div>
      </section>

      {prediction && orderOpen ? (
        <QuickOrderModal
          open={orderOpen}
          onOpenChange={setOrderOpen}
          productId={product.id}
          productName={product.name}
          warehouseName={product.warehouseName ?? "Entrepôt"}
          suggestedQuantity={prediction.reorderQuantity}
          prediction={prediction}
        />
      ) : null}
    </div>
  )
}
