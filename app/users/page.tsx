"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { Users, Loader2, Pencil, Building2, Plus, Trash2 } from "lucide-react"
import toast from "react-hot-toast"
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table"
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogContent,
} from "@/components/ui/dialog"
import { Select } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { TableSkeleton } from "@/components/shared/skeletons"
import { useAuth } from "@/lib/hooks/useAuth"
import { useWarehouses } from "@/lib/hooks/useSupabase"
import { getUsers, updateUserRole, assignUserWarehouse } from "@/lib/queries"
import { invalidateCache } from "@/lib/cache"
import { USER_MSG, logError } from "@/lib/user-errors"
import type { UserProfile, Role, ApiResult } from "@/types"

const ROLE_LABEL: Record<Role, string> = {
  admin: "Admin",
  manager: "Manager",
  operator: "Opérateur",
}

const ROLE_BADGE: Record<Role, string> = {
  admin: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20",
  manager: "bg-blue-50 text-blue-700 ring-1 ring-blue-600/20",
  operator: "bg-gray-50 text-gray-600 ring-1 ring-gray-400/20",
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
}

export default function UsersPage() {
  const router = useRouter()
  const { profile, loading: authLoading } = useAuth()
  const { data: warehouses } = useWarehouses()

  const [users, setUsers] = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Dialogs
  const [roleTarget, setRoleTarget] = useState<UserProfile | null>(null)
  const [warehouseTarget, setWarehouseTarget] = useState<UserProfile | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<UserProfile | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!authLoading && profile && profile.role !== "admin") {
      router.replace("/dashboard")
    }
  }, [authLoading, profile, router])

  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      invalidateCache("users")
      setUsers(await getUsers())
    } catch (err) {
      logError("users-page", err)
      setError(USER_MSG.loadUsers)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    getUsers()
      .then((data) => { if (!cancelled) { setUsers(data); setError(null) } })
      .catch((err) => {
        if (!cancelled) {
          logError("users-page", err)
          setError(USER_MSG.loadUsers)
        }
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  // ----- Créer un utilisateur -----
  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setSaving(true)
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.get("email"),
          password: form.get("password"),
          fullName: form.get("fullName"),
          role: form.get("role"),
        }),
      })
      const json = (await res.json()) as ApiResult<{ id: string; email: string }>
      if (!json.success) throw new Error(USER_MSG.create)
      toast.success("Utilisateur créé")
      setCreateOpen(false)
      await loadUsers()
    } catch (err) {
      logError("users-create", err)
      toast.error(USER_MSG.create)
    } finally {
      setSaving(false)
    }
  }

  // ----- Modifier le rôle -----
  async function handleRoleSave(role: Role) {
    if (!roleTarget) return
    setSaving(true)
    try {
      await updateUserRole(roleTarget.id, role)
      toast.success("Rôle mis à jour")
      setRoleTarget(null)
      await loadUsers()
    } catch (err) {
      logError("users-role", err)
      toast.error(USER_MSG.generic)
    } finally {
      setSaving(false)
    }
  }

  // ----- Assigner un entrepôt -----
  async function handleWarehouseSave(warehouseId: number | null) {
    if (!warehouseTarget) return
    setSaving(true)
    try {
      await assignUserWarehouse(warehouseTarget.id, warehouseId)
      toast.success("Entrepôt assigné")
      setWarehouseTarget(null)
      await loadUsers()
    } catch (err) {
      logError("users-warehouse", err)
      toast.error(USER_MSG.generic)
    } finally {
      setSaving(false)
    }
  }

  // ----- Supprimer un utilisateur -----
  async function handleDelete() {
    if (!deleteTarget) return
    setSaving(true)
    try {
      const res = await fetch("/api/admin/users", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: deleteTarget.id }),
      })
      const json = (await res.json()) as ApiResult<null>
      if (!json.success) throw new Error(USER_MSG.delete)
      toast.success("Utilisateur supprimé")
      setDeleteTarget(null)
      await loadUsers()
    } catch (err) {
      logError("users-delete", err)
      toast.error(USER_MSG.delete)
    } finally {
      setSaving(false)
    }
  }

  if (authLoading || (profile && profile.role !== "admin")) {
    return (
      <div className="flex items-center justify-center py-20 text-gray-500">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950">
            <Users className="h-6 w-6 text-emerald-600" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-gray-900 sm:text-2xl dark:text-white">Gestion des utilisateurs</h1>
            <p className="text-sm text-gray-500">Rôles et affectation des entrepôts</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors duration-150 hover:bg-emerald-700 sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          Ajouter utilisateur
        </button>
      </header>

      {error ? (
        <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600 ring-1 ring-red-600/20">{error}</div>
      ) : loading ? (
        <TableSkeleton rows={8} />
      ) : (
        <>
        <div className="flex flex-col gap-3 md:hidden">
          {users.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucun utilisateur.</p>
          ) : (
            users.map((u) => (
              <article
                key={u.id}
                className="rounded-xl bg-white p-4 ring-1 ring-gray-100 dark:bg-gray-900 dark:ring-gray-800"
              >
                <p className="font-medium text-gray-900 dark:text-white">
                  {u.fullName || "—"}
                </p>
                <p className="mt-0.5 text-sm text-gray-500">{u.email}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${ROLE_BADGE[u.role]}`}>
                    {ROLE_LABEL[u.role]}
                  </span>
                  {u.warehouseName ? (
                    <span className="text-xs text-gray-400">{u.warehouseName}</span>
                  ) : null}
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRoleTarget(u)}
                    className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Rôle
                  </button>
                  <button
                    type="button"
                    onClick={() => setWarehouseTarget(u)}
                    className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs"
                  >
                    <Building2 className="h-3.5 w-3.5" />
                    Entrepôt
                  </button>
                  {u.id !== profile?.id && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(u)}
                      className="inline-flex items-center gap-1 rounded-md border border-danger/40 px-2 py-1 text-xs text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Supprimer
                    </button>
                  )}
                </div>
              </article>
            ))
          )}
        </div>

        <div className="hidden overflow-hidden rounded-xl bg-white ring-1 ring-gray-100 md:block dark:bg-gray-900 dark:ring-gray-800">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Nom</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Rôle</TableHead>
                <TableHead>Entrepôt assigné</TableHead>
                <TableHead>Date création</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={6} className="text-muted-foreground">
                    Aucun utilisateur. Vérifie la table user_profiles.
                  </TableCell>
                </TableRow>
              ) : (
                users.map((u, index) => (
                  <motion.tr
                    key={u.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: index * 0.05 }}
                    className="border-b border-border/60 transition-colors hover:bg-muted/60"
                  >
                    <TableCell className="font-medium text-foreground">{u.fullName || "—"}</TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>
                      <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${ROLE_BADGE[u.role]}`}>
                        {ROLE_LABEL[u.role]}
                      </span>
                    </TableCell>
                    <TableCell>{u.warehouseName ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{u.createdAt ? formatDate(u.createdAt) : "—"}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => setRoleTarget(u)}
                          className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-foreground/80 transition-colors hover:bg-muted"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Rôle
                        </button>
                        <button
                          type="button"
                          onClick={() => setWarehouseTarget(u)}
                          className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-foreground/80 transition-colors hover:bg-muted"
                        >
                          <Building2 className="h-3.5 w-3.5" />
                          Entrepôt
                        </button>
                        {u.id !== profile?.id && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(u)}
                            className="inline-flex items-center gap-1 rounded-md border border-danger/40 px-2 py-1 text-xs text-danger transition-colors hover:bg-danger/15"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Supprimer
                          </button>
                        )}
                      </div>
                    </TableCell>
                  </motion.tr>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        </>
      )}

      {/* Dialog : créer un utilisateur */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogHeader>
          <DialogTitle>Ajouter un utilisateur</DialogTitle>
        </DialogHeader>
        <DialogContent>
          <form onSubmit={handleCreate} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground/80">Nom complet</label>
              <Input name="fullName" placeholder="Ex: Jean Dupont" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground/80">Email</label>
              <Input name="email" type="email" required placeholder="utilisateur@scr.cm" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground/80">Mot de passe</label>
              <Input name="password" type="password" required placeholder="Min. 6 caractères" minLength={6} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground/80">Rôle</label>
              <Select name="role" defaultValue="operator">
                <option value="operator">Opérateur</option>
                <option value="manager">Manager</option>
                <option value="admin">Admin</option>
              </Select>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:opacity-90 disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Créer l&apos;utilisateur
            </button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog : modifier le rôle */}
      <Dialog open={roleTarget !== null} onOpenChange={() => setRoleTarget(null)}>
        <DialogHeader>
          <DialogTitle>Modifier le rôle</DialogTitle>
        </DialogHeader>
        <DialogContent>
          {roleTarget ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleRoleSave(new FormData(e.currentTarget).get("role") as Role)
              }}
              className="flex flex-col gap-4"
            >
              <p className="text-sm text-muted-foreground">
                Utilisateur : <span className="text-foreground">{roleTarget.fullName || roleTarget.email}</span>
              </p>
              <Select name="role" defaultValue={roleTarget.role}>
                <option value="operator">Opérateur</option>
                <option value="manager">Manager</option>
                <option value="admin">Admin</option>
              </Select>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:opacity-90 disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Enregistrer
              </button>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Dialog : assigner un entrepôt */}
      <Dialog open={warehouseTarget !== null} onOpenChange={() => setWarehouseTarget(null)}>
        <DialogHeader>
          <DialogTitle>Assigner un entrepôt</DialogTitle>
        </DialogHeader>
        <DialogContent>
          {warehouseTarget ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const raw = new FormData(e.currentTarget).get("warehouseId") as string
                handleWarehouseSave(raw === "" ? null : Number(raw))
              }}
              className="flex flex-col gap-4"
            >
              <p className="text-sm text-muted-foreground">
                Utilisateur : <span className="text-foreground">{warehouseTarget.fullName || warehouseTarget.email}</span>
              </p>
              <Select name="warehouseId" defaultValue={warehouseTarget.warehouseId?.toString() ?? ""}>
                <option value="">Aucun</option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </Select>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:opacity-90 disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Enregistrer
              </button>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Dialog : confirmer la suppression */}
      <Dialog open={deleteTarget !== null} onOpenChange={() => setDeleteTarget(null)}>
        <DialogHeader>
          <DialogTitle>Supprimer l&apos;utilisateur</DialogTitle>
        </DialogHeader>
        <DialogContent>
          {deleteTarget ? (
            <div className="flex flex-col gap-5">
              <p className="text-sm text-foreground/90">
                Supprimer définitivement{" "}
                <span className="font-semibold text-foreground">
                  {deleteTarget.fullName || deleteTarget.email}
                </span>{" "}
                ? Cette action est irréversible.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="flex-1 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground/80 transition-colors hover:bg-muted"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={saving}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-danger px-4 py-2 text-sm font-medium text-background transition-colors hover:opacity-90 disabled:opacity-60"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                  Supprimer
                </button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
