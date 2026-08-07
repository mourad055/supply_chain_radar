"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import {
  Loader2,
  LogIn,
  UserCog,
  Users,
  Warehouse,
} from "lucide-react"
import toast from "react-hot-toast"
import { ScrLogo } from "@/components/shared/scr-logo"
import { useAuth } from "@/lib/hooks/useAuth"
import { getHomeForRole } from "@/lib/rbac"
import type { Role } from "@/types"
import { cn } from "@/lib/utils"

const DEMO_PASSWORD = "DemoScr2026!"

const QUICK_LOGINS: {
  email: string
  role: Role
  label: string
  home: string
  icon: typeof Warehouse
}[] = [
  {
    email: "ops@scr.cm",
    role: "operator",
    label: "Opérateur",
    home: "/ops",
    icon: Warehouse,
  },
  {
    email: "manager@scr.cm",
    role: "manager",
    label: "Manager",
    home: "/manage",
    icon: Users,
  },
  {
    email: "admin@scr.cm",
    role: "admin",
    label: "Admin",
    home: "/admin",
    icon: UserCog,
  },
]

const inputClass =
  "w-full min-h-11 rounded-lg border border-border bg-input px-3.5 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:bg-card focus:ring-2 focus:ring-ring/30"

export default function LoginPage() {
  const router = useRouter()
  const { signIn } = useAuth()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [quickLoading, setQuickLoading] = useState<Role | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function loginWithCredentials(nextEmail: string, nextPassword: string) {
    setLoading(true)
    setError(null)

    const { error: signInError, role } = await signIn(nextEmail, nextPassword)

    if (signInError) {
      setError(signInError)
      setLoading(false)
      setQuickLoading(null)
      return
    }

    toast.success("Connexion réussie")
    router.push(getHomeForRole(role ?? "operator"))
    router.refresh()
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    await loginWithCredentials(email, password)
  }

  async function handleQuickLogin(demo: (typeof QUICK_LOGINS)[number]) {
    setEmail(demo.email)
    setPassword(DEMO_PASSWORD)
    setQuickLoading(demo.role)
    await loginWithCredentials(demo.email, DEMO_PASSWORD)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="overflow-hidden rounded-xl border border-border bg-card shadow-[var(--shadow-card)] md:grid md:grid-cols-2"
    >
      {/* Panneau marque — noir (squelette FC) */}
      <div className="relative hidden flex-col justify-between bg-foreground p-8 text-background md:flex dark:bg-zinc-950">
        <div>
          <Link href="/" className="inline-flex">
            <ScrLogo size={44} />
          </Link>
          <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
            Supply Chain Radar
          </p>
          <h1 className="mt-3 text-2xl font-bold leading-tight tracking-tight">
            Supervision logistique
          </h1>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-zinc-400">
            Trois espaces, une mission : ops exécute, manager pilote, admin
            gouverne.
          </p>
        </div>

        <ul className="space-y-2 text-sm text-zinc-300">
          <li className="flex items-center gap-2 border-l-2 border-primary pl-3">
            Accès par rôle
          </li>
          <li className="flex items-center gap-2 border-l-2 border-zinc-600 pl-3">
            Alertes & stocks temps réel
          </li>
          <li className="flex items-center gap-2 border-l-2 border-zinc-600 pl-3">
            Décisions IA & radar
          </li>
        </ul>
      </div>

      {/* Formulaire — blanc */}
      <div className="flex flex-col justify-center p-6 sm:p-8 md:p-10">
        <div className="mb-6 md:hidden">
          <Link href="/">
            <ScrLogo size={40} showWordmark />
          </Link>
        </div>

        <h2 className="text-xl font-bold tracking-tight text-foreground">
          Connexion
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Accédez à votre espace métier
        </p>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-[13px] font-medium text-foreground"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vous@entreprise.cm"
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-[13px] font-medium text-foreground"
            >
              Mot de passe
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className={inputClass}
            />
          </div>

          {error ? (
            <div className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2.5 text-sm text-danger">
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && !quickLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogIn className="h-4 w-4" />
            )}
            {loading && !quickLoading ? "Connexion…" : "Se connecter"}
          </button>

          <div>
            <div className="relative mb-3 flex items-center gap-3">
              <span className="h-px flex-1 bg-border" />
              <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Démo rapide
              </span>
              <span className="h-px flex-1 bg-border" />
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {QUICK_LOGINS.map((demo) => {
                const Icon = demo.icon
                const busy = quickLoading === demo.role
                return (
                  <button
                    key={demo.email}
                    type="button"
                    disabled={loading}
                    onClick={() => void handleQuickLogin(demo)}
                    className={cn(
                      "inline-flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg border border-border bg-card px-2 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 disabled:opacity-60"
                    )}
                    title={`${demo.email} → ${demo.home}`}
                  >
                    {busy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                    ) : (
                      <Icon className="h-3.5 w-3.5 text-primary" />
                    )}
                    <span>{demo.label}</span>
                    <span className="font-normal text-muted-foreground">
                      {demo.home}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <p className="text-center text-sm text-muted-foreground">
            Pas encore de compte ?{" "}
            <Link
              href="/register"
              className="font-medium text-primary hover:underline"
            >
              Créer un compte opérateur
            </Link>
          </p>
          <p className="text-center text-xs text-muted-foreground">
            <Link href="/" className="hover:text-foreground hover:underline">
              ← Retour à l&apos;accueil
            </Link>
          </p>
        </form>
      </div>
    </motion.div>
  )
}
