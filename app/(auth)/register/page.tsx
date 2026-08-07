"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { Loader2, UserPlus } from "lucide-react"
import toast from "react-hot-toast"
import { ScrLogo } from "@/components/shared/scr-logo"
import { useAuth } from "@/lib/hooks/useAuth"
import { getHomeForRole } from "@/lib/rbac"
import { USER_MSG } from "@/lib/user-errors"

const inputClass =
  "w-full min-h-11 rounded-lg border border-border bg-input px-3.5 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:bg-card focus:ring-2 focus:ring-ring/30"

export default function RegisterPage() {
  const router = useRouter()
  const { signUp } = useAuth()

  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères.")
      return
    }

    if (password !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas.")
      return
    }

    setLoading(true)
    const result = await signUp(email.trim(), password, fullName.trim())

    if (result.error) {
      setError(result.error)
      setLoading(false)
      return
    }

    if (result.needsEmailConfirmation) {
      toast.success(USER_MSG.signupConfirm)
      router.push("/login")
      return
    }

    toast.success("Compte opérateur créé — bienvenue sur /ops")
    router.push(getHomeForRole("operator"))
    router.refresh()
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="overflow-hidden rounded-xl border border-border bg-card shadow-[var(--shadow-card)] md:grid md:grid-cols-2"
    >
      <div className="relative hidden flex-col justify-between bg-foreground p-8 text-background md:flex dark:bg-zinc-950">
        <div>
          <Link href="/" className="inline-flex">
            <ScrLogo size={44} />
          </Link>
          <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
            Inscription
          </p>
          <h1 className="mt-3 text-2xl font-bold leading-tight tracking-tight">
            Compte opérateur
          </h1>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-zinc-400">
            Accès espace <strong className="text-background">/ops</strong> :
            alertes, stocks, suivi des commandes. Manager et admin sont
            attribués par un administrateur.
          </p>
        </div>
        <p className="text-xs text-zinc-500">
          Après inscription → redirection automatique vers /ops
        </p>
      </div>

      <div className="flex flex-col justify-center p-6 sm:p-8 md:p-10">
        <div className="mb-6 md:hidden">
          <Link href="/">
            <ScrLogo size={40} showWordmark />
          </Link>
        </div>

        <h2 className="text-xl font-bold tracking-tight text-foreground">
          Créer un compte opérateur
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Accès terrain — alertes, stocks, commandes
        </p>

        <div className="mt-4 rounded-lg border border-primary/25 bg-primary/5 px-3 py-2.5 text-sm">
          <p className="font-semibold text-primary">Rôle attribué : Opérateur</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Élévation manager / admin uniquement via /admin/users
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3.5">
          <div>
            <label
              htmlFor="fullName"
              className="mb-1.5 block text-[13px] font-medium text-foreground"
            >
              Nom complet
            </label>
            <input
              id="fullName"
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ex: Jean Dupont"
              className={inputClass}
            />
          </div>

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
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min. 6 caractères"
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="mb-1.5 block text-[13px] font-medium text-foreground"
            >
              Confirmer le mot de passe
            </label>
            <input
              id="confirmPassword"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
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
            className="mt-1 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            {loading ? "Création…" : "Créer mon compte opérateur"}
          </button>

          <p className="text-center text-sm text-muted-foreground">
            Déjà un compte ?{" "}
            <Link
              href="/login"
              className="font-medium text-primary hover:underline"
            >
              Se connecter
            </Link>
          </p>
        </form>
      </div>
    </motion.div>
  )
}
