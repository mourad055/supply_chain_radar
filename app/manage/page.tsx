"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  ArrowRight,
  Bot,
  LayoutDashboard,
  ShoppingCart,
  Truck,
  Warehouse,
} from "lucide-react"
import { AgentPanel } from "@/components/dashboard/agent-panel"
import { useAlerts, useKPIs } from "@/lib/hooks/useSupabase"
import { getSupplyChainAgent } from "@/lib/agent/supply-chain-agent"
import { ROLE_MISSION } from "@/lib/rbac"
import { cn } from "@/lib/utils"

export default function ManageHomePage() {
  const { data: kpis, loading: kpisLoading } = useKPIs()
  const { data: alerts } = useAlerts()
  const [agentStatus, setAgentStatus] = useState<"running" | "idle" | "analyzing">(
    "idle"
  )

  useEffect(() => {
    const agent = getSupplyChainAgent()
    const tick = () => setAgentStatus(agent.getStatus())
    tick()
    const id = setInterval(tick, 4000)
    return () => clearInterval(id)
  }, [])

  const critical = alerts.filter((a) => a.urgency === "critique").length

  return (
    <div className="scr-page">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-foreground">
            Espace pilotage
          </p>
          <h1 className="mt-1 text-2xl font-bold text-foreground">
            Cockpit logistique
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {ROLE_MISSION.manager}
          </p>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
            agentStatus === "running"
              ? "bg-success/15 text-success"
              : "bg-muted text-muted-foreground"
          )}
        >
          <Bot className="h-3.5 w-3.5" />
          Agent {agentStatus === "running" ? "LIVE" : agentStatus}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Link href="/manage/dashboard" className="scr-kpi">
          <p className="text-xs uppercase text-muted-foreground">Remplissage</p>
          <p className="mt-2 text-3xl font-bold text-foreground">
            {kpisLoading || !kpis ? "—" : `${kpis.fillRate}%`}
          </p>
        </Link>
        <Link href="/manage/alerts" className="scr-kpi hover:border-danger/40">
          <p className="text-xs uppercase text-muted-foreground">Critiques</p>
          <p className="mt-2 text-3xl font-bold text-danger">{critical}</p>
        </Link>
        <Link href="/manage/warehouses" className="scr-kpi">
          <p className="text-xs uppercase text-muted-foreground">Entrepôts</p>
          <p className="mt-2 text-3xl font-bold text-foreground">
            {kpisLoading || !kpis ? "—" : kpis.totalWarehouses}
          </p>
        </Link>
        <Link href="/manage/products" className="scr-kpi">
          <p className="text-xs uppercase text-muted-foreground">Produits</p>
          <p className="mt-2 text-3xl font-bold text-foreground">
            {kpisLoading || !kpis ? "—" : kpis.totalProducts}
          </p>
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <AgentPanel />
        </div>
        <section className="scr-panel p-4 lg:col-span-2">
          <h2 className="mb-3 text-sm font-semibold text-foreground">
            Actions pilotage
          </h2>
          <ul className="space-y-2">
            {[
              {
                href: "/manage/dashboard",
                label: "Dashboard complet",
                icon: LayoutDashboard,
              },
              {
                href: "/manage/orders",
                label: "Commandes & transferts",
                icon: ShoppingCart,
              },
              { href: "/manage/suppliers", label: "Fournisseurs", icon: Truck },
              { href: "/manage/agent-log", label: "Journal Agent IA", icon: Bot },
              { href: "/ops", label: "Vue opérations", icon: Warehouse },
            ].map((item) => {
              const Icon = item.icon
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="flex items-center gap-2 rounded-lg border border-border px-3 py-2.5 text-sm font-medium hover:bg-muted"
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
