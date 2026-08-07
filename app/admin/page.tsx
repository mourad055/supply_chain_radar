"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  ArrowRight,
  Bot,
  FlaskConical,
  LayoutDashboard,
  Settings,
  Sparkles,
  Users,
} from "lucide-react"
import { useAuth } from "@/lib/hooks/useAuth"
import { getUsers } from "@/lib/queries"
import { ROLE_MISSION } from "@/lib/rbac"
import type { UserProfile } from "@/types"

export default function AdminHomePage() {
  const { profile } = useAuth()
  const [users, setUsers] = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    getUsers()
      .then((list) => {
        if (!cancelled) setUsers(list)
      })
      .catch(() => {
        if (!cancelled) setUsers([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const byRole = {
    admin: users.filter((u) => u.role === "admin").length,
    manager: users.filter((u) => u.role === "manager").length,
    operator: users.filter((u) => u.role === "operator").length,
  }

  const simulatorEnabled =
    process.env.NODE_ENV === "development" ||
    process.env.NEXT_PUBLIC_ENABLE_SIMULATOR === "true"

  return (
    <div className="scr-page">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">
          Espace gouvernance
        </p>
        <h1 className="mt-1 text-2xl font-bold text-foreground">
          Administration
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {ROLE_MISSION.admin}
          {profile?.fullName ? ` — ${profile.fullName}` : ""}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Link href="/admin/users" className="scr-kpi">
          <p className="text-xs uppercase text-muted-foreground">Utilisateurs</p>
          <p className="mt-2 text-3xl font-bold text-foreground">
            {loading ? "—" : users.length}
          </p>
        </Link>
        <div className="scr-kpi">
          <p className="text-xs uppercase text-muted-foreground">Admins</p>
          <p className="mt-2 text-3xl font-bold text-primary">
            {loading ? "—" : byRole.admin}
          </p>
        </div>
        <div className="scr-kpi">
          <p className="text-xs uppercase text-muted-foreground">Managers</p>
          <p className="mt-2 text-3xl font-bold text-foreground">
            {loading ? "—" : byRole.manager}
          </p>
        </div>
        <div className="scr-kpi">
          <p className="text-xs uppercase text-muted-foreground">Opérateurs</p>
          <p className="mt-2 text-3xl font-bold text-foreground">
            {loading ? "—" : byRole.operator}
          </p>
        </div>
      </div>

      <section className="scr-panel p-4">
        <h2 className="mb-3 text-sm font-semibold text-foreground">
          Entrées gouvernance
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              href: "/admin/users",
              label: "Utilisateurs & rôles",
              desc: "Affecter rôles et entrepôts",
              icon: Users,
            },
            {
              href: "/admin/settings",
              label: "Paramètres",
              desc: "Préférences application",
              icon: Settings,
            },
            {
              href: "/admin/ai-showcase",
              label: "Intelligence",
              desc: "4 modules IA compétition",
              icon: Sparkles,
            },
            {
              href: "/admin/agent-log",
              label: "Journal Agent",
              desc: "Audit des décisions",
              icon: Bot,
            },
            {
              href: "/manage",
              label: "Espace pilotage",
              desc: "Super-set manager",
              icon: LayoutDashboard,
            },
          ].map((item) => {
            const Icon = item.icon
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="flex h-full flex-col rounded-xl border border-border p-4 hover:border-primary/40 hover:bg-primary/5"
                >
                  <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Icon className="h-4 w-4 text-primary" />
                    {item.label}
                    <ArrowRight className="ml-auto h-3.5 w-3.5 text-muted-foreground" />
                  </span>
                  <span className="mt-2 text-xs text-muted-foreground">
                    {item.desc}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="scr-panel border-accent/20 p-4">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
            <FlaskConical className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Simulateur de crise
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Réservé admin{simulatorEnabled ? "" : " (désactivé hors démo)"}.
              Bouton flottant en bas à droite de cet espace pour forcer un stock
              critique et déclencher l&apos;agent.
            </p>
            {!simulatorEnabled ? (
              <p className="mt-2 text-xs text-warning">
                Activez avec{" "}
                <code className="rounded bg-muted px-1">
                  NEXT_PUBLIC_ENABLE_SIMULATOR=true
                </code>{" "}
                ou lancez en mode développement.
              </p>
            ) : (
              <p className="mt-2 text-xs font-medium text-success">
                Simulateur disponible sur cet espace.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
