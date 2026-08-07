"use client"

import { useState } from "react"
import toast from "react-hot-toast"
import { Loader2, Shield } from "lucide-react"
import { useAuth } from "@/lib/hooks/useAuth"
import { useWarehouses } from "@/lib/hooks/useSupabase"
import { changePassword, updateOwnProfile } from "@/lib/profile-service"
import type { Role } from "@/types"
import { cn } from "@/lib/utils"

const ROLE_LABEL: Record<Role, string> = {
  admin: "Administrateur",
  manager: "Manager",
  operator: "Opérateur",
}

function initials(name: string, email: string): string {
  const base = name.trim() || email
  const parts = base.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return base.slice(0, 2).toUpperCase()
}

export function AccountSettingsForm() {
  const { user, profile, refreshProfile } = useAuth()
  const { data: warehouses } = useWarehouses()

  const [fullNameDraft, setFullNameDraft] = useState<string | null>(null)
  const [savingProfile, setSavingProfile] = useState(false)
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [savingPassword, setSavingPassword] = useState(false)

  const warehouseName =
    profile?.warehouseName ??
    warehouses.find((w) => w.id === profile?.warehouseId)?.name ??
    "—"

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault()
    if (!user) return
    const fullName = (fullNameDraft ?? profile?.fullName ?? "").trim()
    setSavingProfile(true)
    const res = await updateOwnProfile(user.id, { fullName })
    setSavingProfile(false)
    if (res.success) {
      toast.success(res.message)
      await refreshProfile()
    } else {
      toast.error(res.message)
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault()
    if (newPassword !== confirmPassword) {
      toast.error("Les mots de passe ne correspondent pas.")
      return
    }
    setSavingPassword(true)
    const res = await changePassword(newPassword)
    setSavingPassword(false)
    if (res.success) {
      toast.success(res.message)
      setNewPassword("")
      setConfirmPassword("")
    } else {
      toast.error(res.message)
    }
  }

  if (!user || !profile) {
    return (
      <p className="text-sm text-muted-foreground">Chargement du compte…</p>
    )
  }

  const email = user.email ?? profile.email
  const fullName = fullNameDraft ?? profile.fullName

  return (
    <div className="space-y-6">
      <section className="rounded-xl bg-card p-5 ring-1 ring-border dark:bg-card dark:ring-border">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-lg font-bold text-primary dark:bg-primary/15 dark:text-primary">
            {initials(fullName, email)}
          </span>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {fullName || "Utilisateur"}
            </h2>
            <p className="text-sm text-muted-foreground">{email}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground dark:bg-muted dark:text-muted-foreground">
                <Shield className="h-3 w-3" />
                {ROLE_LABEL[profile.role]}
              </span>
              {profile.warehouseId ? (
                <span className="rounded-full bg-accent/10 px-2.5 py-0.5 text-xs text-accent dark:bg-accent/15 dark:text-accent">
                  {warehouseName}
                </span>
              ) : null}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Membre depuis{" "}
              {new Date(profile.createdAt).toLocaleDateString("fr-FR", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>
        </div>
      </section>

      <form
        onSubmit={handleSaveProfile}
        className="rounded-xl bg-card p-5 ring-1 ring-border dark:bg-card dark:ring-border"
      >
        <h2 className="text-base font-semibold text-foreground">
          Informations personnelles
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Modifiez votre nom affiché dans l&apos;application.
        </p>
        <div className="mt-4 space-y-4">
          <label className="block text-sm">
            <span className="font-medium text-foreground dark:text-muted-foreground">
              Nom complet
            </span>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullNameDraft(e.target.value)}
              required
              className="mt-1 w-full max-w-md rounded-lg border border-border bg-muted px-3 py-2.5 text-sm focus:ring-2 focus:ring-ring dark:border-border dark:bg-muted"
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-foreground dark:text-muted-foreground">
              Email
            </span>
            <input
              type="email"
              value={email}
              disabled
              className="mt-1 w-full max-w-md cursor-not-allowed rounded-lg border border-border bg-muted px-3 py-2.5 text-sm text-muted-foreground dark:border-border dark:bg-muted"
            />
            <span className="mt-1 block text-xs text-muted-foreground">
              L&apos;email est géré par l&apos;administrateur (Supabase Auth).
            </span>
          </label>
        </div>
        <button
          type="submit"
          disabled={savingProfile}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          {savingProfile ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : null}
          Enregistrer le profil
        </button>
      </form>

      <form
        onSubmit={handleChangePassword}
        className="rounded-xl bg-card p-5 ring-1 ring-border dark:bg-card dark:ring-border"
      >
        <h2 className="text-base font-semibold text-foreground">
          Sécurité
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Choisissez un mot de passe d&apos;au moins 6 caractères.
        </p>
        <div className="mt-4 grid max-w-md gap-4 sm:grid-cols-2">
          <label className="block text-sm sm:col-span-2">
            <span className="font-medium text-foreground dark:text-muted-foreground">
              Nouveau mot de passe
            </span>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              minLength={6}
              className="mt-1 w-full rounded-lg border border-border bg-muted px-3 py-2.5 text-sm focus:ring-2 focus:ring-ring dark:border-border dark:bg-muted"
            />
          </label>
          <label className="block text-sm sm:col-span-2">
            <span className="font-medium text-foreground dark:text-muted-foreground">
              Confirmer le mot de passe
            </span>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              minLength={6}
              className="mt-1 w-full rounded-lg border border-border bg-muted px-3 py-2.5 text-sm focus:ring-2 focus:ring-ring dark:border-border dark:bg-muted"
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={savingPassword || !newPassword}
          className={cn(
            "mt-4 inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50 dark:border-border dark:text-muted-foreground"
          )}
        >
          {savingPassword ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : null}
          Mettre à jour le mot de passe
        </button>
      </form>
    </div>
  )
}
