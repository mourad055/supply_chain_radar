"use client"

import { useMemo, useState } from "react"
import { Bell, Sparkles } from "lucide-react"
import { DataTable, type DataTableColumn } from "@/components/shared/data-table"
import { SidePanel } from "@/components/shared/side-panel"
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
  const [panelOpen, setPanelOpen] = useState(false)
  const [selected, setSelected] = useState<Alert | null>(null)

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

  function openAnalyze(alert: Alert) {
    setSelected(alert)
    setPanelOpen(true)
  }

  const columns: DataTableColumn<Alert>[] = [
    {
      key: "product",
      header: "Produit",
      cell: (row) => (
        <span className="font-medium text-gray-900 dark:text-white">
          {productNames.get(row.productId) ?? `#${row.productId}`}
        </span>
      ),
    },
    {
      key: "warehouse",
      header: "Entrepôt",
      hideBelow: "md",
      cell: (row) =>
        warehouseNames.get(row.warehouseId) ?? `#${row.warehouseId}`,
    },
    {
      key: "message",
      header: "Message",
      hideBelow: "md",
      cell: (row) => (
        <span className="max-w-xs truncate">{row.message}</span>
      ),
    },
    {
      key: "urgency",
      header: "Urgence",
      cell: (row) => (
        <StatusBadge
          variant={alertUrgencyVariant(row.urgency)}
          label={URGENCY_LABEL[row.urgency]}
        />
      ),
    },
    {
      key: "date",
      header: "Date",
      hideBelow: "md",
      cell: (row) => (
        <span className="text-gray-500">{formatDate(row.createdAt)}</span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      cell: (row) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            openAnalyze(row)
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-400"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Analyser
        </button>
      ),
    },
  ]

  const selectedProduct = selected
    ? productsById.get(selected.productId)
    : undefined

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950">
          <Bell className="h-6 w-6 text-emerald-600" />
        </span>
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-xl font-bold text-gray-900 sm:text-2xl dark:text-white">
              Alertes
            </h1>
            <p className="text-sm text-gray-500">
              Suivi des alertes actives par urgence
            </p>
          </div>
          {alerts.length > 0 ? (
            <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-red-500 px-2 text-xs font-medium text-white">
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
            onClick={() => setFilter(tab.value)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-150",
              filter === tab.value
                ? "bg-emerald-600 text-white"
                : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error ? (
        <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3 md:hidden">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-28 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800"
                />
              ))
            ) : filtered.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-400">
                Aucune alerte pour ce filtre.
              </p>
            ) : (
              filtered.map((alert) => (
                <article
                  key={alert.id}
                  className="rounded-xl bg-white p-4 ring-1 ring-gray-100 dark:bg-gray-900 dark:ring-gray-800"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium text-gray-900 dark:text-white">
                      {productNames.get(alert.productId) ??
                        `#${alert.productId}`}
                    </p>
                    <StatusBadge
                      variant={alertUrgencyVariant(alert.urgency)}
                      label={URGENCY_LABEL[alert.urgency]}
                    />
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm text-gray-600 dark:text-gray-400">
                    {alert.message}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-xs text-gray-400">
                    <span>
                      {warehouseNames.get(alert.warehouseId) ??
                        `#${alert.warehouseId}`}
                    </span>
                    <span>{formatDate(alert.createdAt)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openAnalyze(alert)}
                    className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-50 py-2 text-xs font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-400"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Analyser
                  </button>
                </article>
              ))
            )}
          </div>

          <div className="hidden md:block">
            <DataTable
              title="Liste des alertes"
              count={filtered.length}
              columns={columns}
              data={filtered}
              loading={loading}
              searchable
              searchPlaceholder="Filtrer par message, produit…"
              searchFilter={(row, q) => {
                const msg = row.message.toLowerCase()
                const prod = (
                  productNames.get(row.productId) ?? ""
                ).toLowerCase()
                const wh = (
                  warehouseNames.get(row.warehouseId) ?? ""
                ).toLowerCase()
                return msg.includes(q) || prod.includes(q) || wh.includes(q)
              }}
              onRowClick={openAnalyze}
              emptyMessage="Aucune alerte pour ce filtre."
              getRowKey={(row) => row.id}
            />
          </div>
        </>
      )}

      <SidePanel
        isOpen={panelOpen}
        onClose={() => setPanelOpen(false)}
        title="Analyse IA"
      >
        {selected && selectedProduct ? (
          <AIPredictCard
            product={selectedProduct}
            warehouseName={
              warehouseNames.get(selected.warehouseId) ?? "Entrepôt inconnu"
            }
          />
        ) : selected ? (
          <p className="text-sm text-gray-500">
            Produit introuvable pour cette alerte.
          </p>
        ) : null}
      </SidePanel>
    </div>
  )
}
