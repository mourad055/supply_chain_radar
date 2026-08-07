"use client"

import Link from "next/link"
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Package,
  Radar,
  ShoppingCart,
  Warehouse,
} from "lucide-react"
import { useAlerts, useKPIs } from "@/lib/hooks/useSupabase"
import { ROLE_MISSION } from "@/lib/rbac"

export default function OpsHomePage() {
  const { data: alerts, loading: alertsLoading } = useAlerts()
  const { data: kpis, loading: kpisLoading } = useKPIs()

  const critical = alerts.filter((a) => a.urgency === "critique").length
  const recent = alerts.slice(0, 5)

  return (
    <div className="scr-page">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">
          Espace opérations
        </p>
        <h1 className="mt-1 text-2xl font-bold text-foreground">
          Centre d&apos;action
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {ROLE_MISSION.operator}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Link href="/ops/alerts" className="scr-kpi hover:border-danger/40">
          <p className="text-xs font-medium uppercase text-muted-foreground">
            Alertes critiques
          </p>
          <p className="mt-2 text-3xl font-bold text-danger">
            {alertsLoading ? "—" : critical}
          </p>
        </Link>
        <Link href="/ops/alerts" className="scr-kpi">
          <p className="text-xs font-medium uppercase text-muted-foreground">
            Alertes actives
          </p>
          <p className="mt-2 text-3xl font-bold text-foreground">
            {alertsLoading ? "—" : alerts.length}
          </p>
        </Link>
        <Link href="/ops/warehouses" className="scr-kpi">
          <p className="text-xs font-medium uppercase text-muted-foreground">
            Entrepôts
          </p>
          <p className="mt-2 text-3xl font-bold text-foreground">
            {kpisLoading || !kpis ? "—" : kpis.totalWarehouses}
          </p>
        </Link>
        <Link href="/ops/products" className="scr-kpi">
          <p className="text-xs font-medium uppercase text-muted-foreground">
            Remplissage
          </p>
          <p className="mt-2 text-3xl font-bold text-foreground">
            {kpisLoading || !kpis ? "—" : `${kpis.fillRate}%`}
          </p>
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="scr-panel p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <AlertTriangle className="h-4 w-4 text-danger" />
              File du jour
            </h2>
            <Link
              href="/ops/alerts"
              className="text-xs font-medium text-primary hover:underline"
            >
              Voir tout
            </Link>
          </div>
          {alertsLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-12 animate-pulse rounded-lg bg-muted" />
              ))}
            </div>
          ) : recent.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Aucune alerte — réseau nominal.
            </p>
          ) : (
            <ul className="space-y-2">
              {recent.map((a) => (
                <li key={a.id}>
                  <Link
                    href="/ops/alerts"
                    className="flex items-start justify-between gap-2 rounded-lg border border-border px-3 py-2 hover:bg-muted"
                  >
                    <span className="text-sm text-foreground line-clamp-2">
                      {a.message}
                    </span>
                    <span
                      className={
                        a.urgency === "critique"
                          ? "shrink-0 text-[10px] font-bold uppercase text-danger"
                          : "shrink-0 text-[10px] font-bold uppercase text-warning"
                      }
                    >
                      {a.urgency}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="scr-panel p-4">
          <h2 className="mb-3 text-sm font-semibold text-foreground">
            Accès rapides
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {[
              { href: "/ops/alerts", label: "Alertes", icon: Bell },
              { href: "/ops/radar", label: "Radar 3D", icon: Radar },
              { href: "/ops/orders", label: "Commandes", icon: ShoppingCart },
              { href: "/ops/warehouses", label: "Entrepôts", icon: Warehouse },
              { href: "/ops/products", label: "Produits", icon: Package },
            ].map((item) => {
              const Icon = item.icon
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="flex items-center gap-2 rounded-lg border border-border px-3 py-2.5 text-sm font-medium text-foreground hover:border-primary/40 hover:bg-primary/5"
                  >
                    <Icon className="h-4 w-4 text-primary" />
                    {item.label}
                    <ArrowRight className="ml-auto h-3.5 w-3.5 text-muted-foreground" />
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    </div>
  )
}
