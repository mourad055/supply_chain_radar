"use client"

import { useMemo, useState } from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import {
  Warehouse,
  AlertTriangle,
  Package,
  TrendingUp,
  Download,
  ArrowDownCircle,
  ArrowUpCircle,
} from "lucide-react"
import { KpiCard } from "@/components/dashboard/kpi-card"
import { HeroBanner } from "@/components/dashboard/hero-banner"
import { NetworkOverview } from "@/components/dashboard/network-overview"
import { CriticalPredictions } from "@/components/dashboard/critical-predictions"
import { AgentPanel } from "@/components/dashboard/agent-panel"
import { SmartAlertsPanel } from "@/components/dashboard/smart-alerts-panel"
import { GlobalReportButton } from "@/components/dashboard/global-report-button"
import { AIPredictCard } from "@/components/dashboard/ai-predict-card"
import { DataTable, type DataTableColumn } from "@/components/shared/data-table"
import { SidePanel } from "@/components/shared/side-panel"
import {
  StatusBadge,
  alertUrgencyVariant,
} from "@/components/shared/status-badge"
import { KPIGridSkeleton, ChartSkeleton } from "@/components/shared/skeletons"
import {
  useKPIs,
  useAlerts,
  useProducts,
  useWarehouses,
  useRecentMovements,
} from "@/lib/hooks/useSupabase"
import type { Alert, Product } from "@/types"
import { downloadDashboardCsv } from "@/lib/dashboard-export"
const StockChart = dynamic(
  () => import("@/components/dashboard/stock-chart").then((m) => m.StockChart),
  { ssr: false, loading: () => <ChartSkeleton /> }
)

const WarehouseStatusChart = dynamic(
  () =>
    import("@/components/dashboard/warehouse-status-chart").then(
      (m) => m.WarehouseStatusChart
    ),
  { ssr: false, loading: () => <ChartSkeleton /> }
)

function ErrorBox({ message }: { message: string }) {
  return (
    <div className="rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger ring-1 ring-danger/20">
      {message}
    </div>
  )
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
}

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `il y a ${mins} min`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `il y a ${hours} h`
  return formatDate(iso)
}

export default function DashboardPage() {
  const { data: kpis, loading: kpisLoading, error: kpisError } = useKPIs()
  const {
    data: alerts,
    loading: alertsLoading,
    error: alertsError,
  } = useAlerts()
  const { data: products } = useProducts()
  const { data: warehouses, loading: warehousesLoading } = useWarehouses()
  const { data: movements, loading: movementsLoading } = useRecentMovements()

  const [panelOpen, setPanelOpen] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [selectedAlert, setSelectedAlert] = useState<{
    alert: Alert
    product: Product
  } | null>(null)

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

  const recentAlerts = useMemo(() => alerts.slice(0, 5), [alerts])

  const todayLabel = new Date().toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  })

  const alertColumns: DataTableColumn<Alert>[] = [
    {
      key: "product",
      header: "Produit",
      cell: (row) => (
        <span className="font-medium text-foreground">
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
      key: "urgency",
      header: "Urgence",
      cell: (row) => (
        <StatusBadge variant={alertUrgencyVariant(row.urgency)} />
      ),
    },
    {
      key: "date",
      header: "Date",
      hideBelow: "md",
      cell: (row) => (
        <span className="text-muted-foreground">{formatDate(row.createdAt)}</span>
      ),
    },
  ]

  function openAlertPanel(alert: Alert) {
    const product = productsById.get(alert.productId)
    if (!product) return
    setSelectedAlert({ alert, product })
    setPanelOpen(true)
  }

  function handleExport() {
    if (!kpis || exporting) return
    setExporting(true)
    try {
      downloadDashboardCsv({
        kpis,
        warehouses,
        products,
        alerts,
        movements,
        productNames,
        warehouseNames,
      })
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="scr-page">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Espace pilotage
          </p>
          <h1 className="mt-1 text-xl font-bold text-foreground sm:text-2xl">
            Dashboard
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Supervision en temps réel — {todayLabel}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <GlobalReportButton />
          <button
            type="button"
            onClick={handleExport}
            disabled={!kpis || exporting}
            className="scr-btn scr-btn--ghost disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {exporting ? "Export…" : "Exporter"}
          </button>
        </div>
      </div>

      {/* KPIs */}
      {kpisError ? (
        <ErrorBox message={kpisError} />
      ) : kpisLoading || !kpis ? (
        <KPIGridSkeleton />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
          <KpiCard
            compact
            index={0}
            title="Total Entrepôts"
            value={kpis.totalWarehouses}
            icon={Warehouse}
            iconColor="text-primary"
            iconBg="bg-primary/10"
            trend={4}
            href="/manage/warehouses"
          />
          <KpiCard
            compact
            index={1}
            title="Alertes Critiques"
            value={kpis.criticalAlerts}
            icon={AlertTriangle}
            iconColor="text-danger"
            iconBg="bg-danger/10"
            trend={kpis.criticalAlerts > 0 ? -12 : 0}
            href="/manage/alerts"
          />
          <KpiCard
            compact
            index={2}
            title="Total Produits"
            value={kpis.totalProducts}
            icon={Package}
            iconColor="text-accent"
            iconBg="bg-accent/10"
            trend={8}
            href="/manage/products"
          />
          <KpiCard
            compact
            index={3}
            title="Taux de Remplissage"
            value={kpis.fillRate}
            suffix="%"
            icon={TrendingUp}
            iconColor="text-warning"
            iconBg="bg-warning/10"
            trend={2}
            href="/manage/radar"
          />
        </div>
      )}

      <HeroBanner availabilityRate={kpis?.fillRate} />

      <SmartAlertsPanel />

      <CriticalPredictions />

      <AgentPanel />

      <NetworkOverview warehouses={warehouses} />

      <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-5 lg:gap-5">
        <div className="scr-panel p-4 sm:p-6 lg:col-span-3">
          <h3 className="mb-4 text-base font-semibold text-foreground sm:text-lg">
            Évolution des stocks
          </h3>
          <StockChart />
        </div>

        <div className="scr-panel p-4 sm:p-6 lg:col-span-2">
          <h3 className="mb-4 text-base font-semibold text-foreground sm:text-lg">
            Statut des entrepôts
          </h3>
          <WarehouseStatusChart
            warehouses={warehouses}
            loading={warehousesLoading}
          />
        </div>
      </div>

      {/* Bas de page */}
      <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-5 lg:gap-5">
        <div className="lg:col-span-3">
          {alertsError ? (
            <ErrorBox message={alertsError} />
          ) : (
            <DataTable
              title="Alertes récentes"
              count={recentAlerts.length}
              columns={alertColumns}
              data={recentAlerts}
              loading={alertsLoading}
              onRowClick={openAlertPanel}
              emptyMessage="Aucune alerte active."
              getRowKey={(row) => row.id}
              actions={
                <Link
                  href="/manage/alerts"
                  className="text-sm font-medium text-primary hover:underline"
                >
                  Voir tout
                </Link>
              }
            />
          )}
        </div>

        <div className="scr-panel p-4 sm:p-6 lg:col-span-2">
          <h3 className="text-base font-semibold text-foreground sm:text-lg">
            Activité récente
          </h3>
          <div className="mt-4">
            {movementsLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-14 animate-pulse rounded-lg bg-muted"
                  />
                ))}
              </div>
            ) : movements.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Aucun mouvement récent.
              </p>
            ) : (
              movements.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center gap-3 border-b border-border py-3 last:border-0"
                >
                  {m.type === "in" ? (
                    <ArrowDownCircle className="h-8 w-8 shrink-0 text-success" />
                  ) : (
                    <ArrowUpCircle className="h-8 w-8 shrink-0 text-danger" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {m.productName ?? `Produit #${m.productId}`}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatRelative(m.createdAt)}
                    </p>
                  </div>
                  <span className="rounded-md bg-muted px-2 py-1 font-mono text-xs text-foreground">
                    {m.type === "in" ? "+" : "-"}
                    {m.quantity}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <SidePanel
        isOpen={panelOpen}
        onClose={() => setPanelOpen(false)}
        title="Analyse IA — alerte"
      >
        {selectedAlert ? (
          <AIPredictCard
            product={selectedAlert.product}
            warehouseName={
              warehouseNames.get(selectedAlert.alert.warehouseId) ??
              "Entrepôt inconnu"
            }
          />
        ) : null}
      </SidePanel>
    </div>
  )
}
