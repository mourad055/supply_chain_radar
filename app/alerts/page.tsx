"use client"

import { useMemo, useState } from "react"
import { Bell, Sparkles } from "lucide-react"
import { MasterDetail } from "@/components/shared/master-detail"
import {
  StatusBadge,
  alertUrgencyVariant,
} from "@/components/shared/status-badge"
import { AIPredictCard } from "@/components/dashboard/ai-predict-card"
import { useAlerts, useProducts, useWarehouses } from "@/lib/hooks/useSupabase"
import type { Alert } from "@/types"
import { cn } from "@/lib/utils"

type UrgencyFilter = "all" | Alert["urgency"]

const URGENCY_LABEL: Record<Alert["urgency"], string> = {
  critique: "Critique",
  moyenne: "Moyenne",
  faible: "Faible",
}

const FILTER_TABS: { value: UrgencyFilter; label: string }[] = [
  { value: "all", label: "Toutes" },
  { value: "critique", label: "Critique" },
  { value: "moyenne", label: "Moyenne" },
  { value: "faible", label: "Faible" },
]

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
}

export default function AlertsPage() {
  const { data: alerts, loading, error } = useAlerts()
  const { data: products } = useProducts()
  const { data: warehouses } = useWarehouses()
  const [filter, setFilter] = useState<UrgencyFilter>("all")
  const [selectedId, setSelectedId] = useState<number | null>(null)

  const productNames = useMemo(
    () => new Map(products.map((p) => [p.id, p.name])),
    [products]
  )
  const productsById = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  )
  const warehouseNames = useMemo(
    () => new Map(warehouses.map((w) => [w.id, w.name])),
    [warehouses]
  )

  const filtered = useMemo(
    () =>
      filter === "all" ? alerts : alerts.filter((a) => a.urgency === filter),
    [alerts, filter]
  )

  return (
    <div className="scr-page">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
          <Bell className="h-6 w-6 text-primary" />
        </span>
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-xl font-bold text-foreground sm:text-2xl">
              Alertes
            </h1>
            <p className="text-sm text-muted-foreground">
              Lister → sélectionner → analyser
            </p>
          </div>
          {alerts.length > 0 ? (
            <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-danger px-2 text-xs font-medium text-background">
              {alerts.length}
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => {
              setFilter(tab.value)
              setSelectedId(null)
            }}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-150",
              filter === tab.value
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <MasterDetail
        items={filtered}
        getId={(a) => a.id}
        selectedId={selectedId}
        onSelect={(a) => setSelectedId(a.id)}
        loading={loading}
        error={error}
        emptyTitle="Aucune alerte pour ce filtre"
        emptyDescription="Les nouvelles alertes apparaîtront ici dès qu’un seuil est franchi."
        masterHeader={
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-foreground">
              Liste ({filtered.length})
            </p>
          </div>
        }
        renderItem={(alert) => (
          <div className="space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-medium text-foreground">
                {productNames.get(alert.productId) ?? `#${alert.productId}`}
              </p>
              <StatusBadge
                variant={alertUrgencyVariant(alert.urgency)}
                label={URGENCY_LABEL[alert.urgency]}
                compact
              />
            </div>
            <p className="line-clamp-2 text-xs text-muted-foreground">
              {alert.message}
            </p>
            <p className="text-[10px] text-muted-foreground">
              {warehouseNames.get(alert.warehouseId) ??
                `#${alert.warehouseId}`}{" "}
              · {formatDate(alert.createdAt)}
            </p>
          </div>
        )}
        renderDetail={(alert) => {
          const product = productsById.get(alert.productId)
          return (
            <div className="space-y-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold text-foreground">
                    {productNames.get(alert.productId) ??
                      `#${alert.productId}`}
                  </h2>
                  <StatusBadge
                    variant={alertUrgencyVariant(alert.urgency)}
                    label={URGENCY_LABEL[alert.urgency]}
                  />
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {warehouseNames.get(alert.warehouseId) ??
                    `Entrepôt #${alert.warehouseId}`}{" "}
                  · {formatDate(alert.createdAt)}
                </p>
              </div>

              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Message
                  </dt>
                  <dd className="mt-1 text-foreground">{alert.message}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Urgence
                  </dt>
                  <dd className="mt-1 capitalize text-foreground">
                    {alert.urgency}
                  </dd>
                </div>
              </dl>

              <div className="rounded-xl border border-border bg-accent/5 p-4">
                <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Sparkles className="h-4 w-4 text-accent" />
                  Analyse IA
                </div>
                {product ? (
                  <AIPredictCard
                    product={product}
                    warehouseName={
                      warehouseNames.get(alert.warehouseId) ??
                      "Entrepôt inconnu"
                    }
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Produit introuvable pour cette alerte.
                  </p>
                )}
              </div>
            </div>
          )
        }}
      />
    </div>
  )
}
