"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import {
  Truck,
  Plus,
  Pencil,
  Star,
  MapPin,
  Mail,
  Phone,
  Loader2,
} from "lucide-react"
import toast from "react-hot-toast"
import { DataTable, type DataTableColumn } from "@/components/shared/data-table"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogContent,
} from "@/components/ui/dialog"
import { useAuth } from "@/lib/hooks/useAuth"
import {
  createSupplier,
  getSupplierStats,
  getSuppliers,
  setSupplierActive,
  updateSupplier,
} from "@/lib/supplier-service"
import type { CreateSupplierInput, Supplier, SupplierStats } from "@/types"
import { USER_MSG, logError } from "@/lib/user-errors"
import { cn } from "@/lib/utils"

const EMPTY_FORM: CreateSupplierInput = {
  name: "",
  location: "",
  rating: 4,
  contactEmail: "",
  contactPhone: "",
  deliveryDays: 7,
  active: true,
}

function RatingStars({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-amber-500">
      <Star className="h-3.5 w-3.5 fill-current" />
      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
        {value.toFixed(1)}
      </span>
    </span>
  )
}

export default function SuppliersPage() {
  const { profile } = useAuth()
  const canManage =
    profile?.role === "admin" || profile?.role === "manager"

  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [stats, setStats] = useState<Map<number, SupplierStats>>(new Map())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showInactive, setShowInactive] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Supplier | null>(null)
  const [form, setForm] = useState<CreateSupplierInput>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  const refreshSuppliers = useCallback(() => {
    setLoading(true)
    return Promise.all([getSuppliers(!showInactive), getSupplierStats()])
      .then(([list, statsMap]) => {
        setSuppliers(list)
        setStats(statsMap)
        setError(null)
      })
      .catch((err) => {
        logError("suppliers-page", err)
        setError(USER_MSG.loadSuppliers)
      })
      .finally(() => setLoading(false))
  }, [showInactive])

  useEffect(() => {
    let cancelled = false

    Promise.all([getSuppliers(!showInactive), getSupplierStats()])
      .then(([list, statsMap]) => {
        if (cancelled) return
        setSuppliers(list)
        setStats(statsMap)
        setError(null)
      })
      .catch((err) => {
        if (cancelled) return
        logError("suppliers-page", err)
        setError(USER_MSG.loadSuppliers)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [showInactive])

  const activeCount = suppliers.filter((s) => s.active).length
  const avgRating =
    suppliers.length > 0
      ? suppliers.reduce((s, x) => s + x.rating, 0) / suppliers.length
      : 0

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setDialogOpen(true)
  }

  function openEdit(s: Supplier) {
    setEditing(s)
    setForm({
      name: s.name,
      location: s.location ?? "",
      rating: s.rating,
      contactEmail: s.contactEmail ?? "",
      contactPhone: s.contactPhone ?? "",
      deliveryDays: s.deliveryDays ?? 7,
      active: s.active,
    })
    setDialogOpen(true)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) {
      toast.error("Le nom est obligatoire.")
      return
    }
    setSaving(true)
    const result = editing
      ? await updateSupplier(editing.id, form)
      : await createSupplier(form)
    setSaving(false)
    if (result.success) {
      toast.success(result.message)
      setDialogOpen(false)
      setLoading(true)
      refreshSuppliers()
    } else {
      toast.error(USER_MSG.save)
    }
  }

  const toggleActive = useCallback(
    async (s: Supplier) => {
      if (!canManage) return
      const res = await setSupplierActive(s.id, !s.active)
      if (res.success) {
        toast.success(
          s.active ? "Fournisseur désactivé." : "Fournisseur réactivé."
        )
        refreshSuppliers()
      } else {
        toast.error(USER_MSG.update)
      }
    },
    [canManage, refreshSuppliers]
  )

  const columns: DataTableColumn<Supplier>[] = [
      {
        key: "name",
        header: "Fournisseur",
        cell: (row) => (
          <div>
            <p className="font-medium text-gray-900 dark:text-white">
              {row.name}
            </p>
            {row.location ? (
              <p className="flex items-center gap-1 text-xs text-gray-400">
                <MapPin className="h-3 w-3" />
                {row.location}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        key: "rating",
        header: "Note",
        cell: (row) => <RatingStars value={row.rating} />,
      },
      {
        key: "delivery",
        header: "Délai",
        hideBelow: "md",
        cell: (row) => `${row.deliveryDays ?? 7} j`,
      },
      {
        key: "orders",
        header: "Commandes",
        cell: (row) => {
          const st = stats.get(row.id)
          return st ? st.orderCount : "—"
        },
      },
      {
        key: "spent",
        header: "Volume (XAF)",
        hideBelow: "lg",
        cell: (row) => {
          const st = stats.get(row.id)
          return st
            ? st.totalSpent.toLocaleString("fr-FR")
            : "—"
        },
      },
      {
        key: "status",
        header: "Statut",
        cell: (row) => (
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-xs font-medium",
              row.active
                ? "bg-emerald-50 text-emerald-700"
                : "bg-gray-100 text-gray-500"
            )}
          >
            {row.active ? "Actif" : "Inactif"}
          </span>
        ),
      },
      {
        key: "actions",
        header: "",
        cell: (row) =>
          canManage ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  openEdit(row)
                }}
                className="text-xs text-emerald-600 hover:underline"
              >
                <Pencil className="inline h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  void toggleActive(row)
                }}
                className="text-xs text-gray-500 hover:underline"
              >
                {row.active ? "Désactiver" : "Activer"}
              </button>
            </div>
          ) : null,
      },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950">
            <Truck className="h-6 w-6 text-blue-600" />
          </span>
          <div>
            <h1 className="text-xl font-bold sm:text-2xl">Fournisseurs</h1>
            <p className="text-sm text-gray-500">
              Partenaires logistiques & réapprovisionnement
            </p>
          </div>
        </div>
        {canManage ? (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Nouveau fournisseur
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { label: "Fournisseurs actifs", value: String(activeCount) },
          { label: "Note moyenne", value: avgRating.toFixed(1) },
          {
            label: "Commandes en cours",
            value: String(
              Array.from(stats.values()).reduce(
                (s, x) => s + x.pendingOrders,
                0
              )
            ),
          },
        ].map((c, i) => (
          <motion.div
            key={c.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="rounded-xl bg-white p-4 ring-1 ring-gray-100 dark:bg-gray-900 dark:ring-gray-800"
          >
            <p className="text-xs text-gray-500">{c.label}</p>
            <p className="mt-1 text-lg font-bold">{c.value}</p>
          </motion.div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-gray-600">
          <input
            type="checkbox"
            checked={showInactive}
            onChange={(e) => {
              setLoading(true)
              setShowInactive(e.target.checked)
            }}
            className="rounded border-gray-300"
          />
          Afficher les inactifs
        </label>
        <Link
          href="/orders"
          className="text-sm text-emerald-600 hover:underline"
        >
          Voir les commandes →
        </Link>
      </div>

      {error ? (
        <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600 ring-1 ring-red-600/20">
          {error}
        </div>
      ) : null}

      <DataTable
        title="Réseau fournisseurs"
        count={suppliers.length}
        columns={columns}
        data={suppliers}
        loading={loading}
        getRowKey={(row) => row.id}
        emptyMessage="Aucun fournisseur enregistré."
        onRowClick={canManage ? openEdit : undefined}
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogHeader>
          <DialogTitle>
            {editing ? "Modifier le fournisseur" : "Nouveau fournisseur"}
          </DialogTitle>
        </DialogHeader>
        <DialogContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="text-sm font-medium">Nom *</label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium">Localisation</label>
              <Input
                value={form.location ?? ""}
                onChange={(e) =>
                  setForm({ ...form, location: e.target.value })
                }
                className="mt-1"
                placeholder="Douala, Yaoundé…"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium">Note (0–5)</label>
                <Input
                  type="number"
                  min={0}
                  max={5}
                  step={0.1}
                  value={form.rating ?? 4}
                  onChange={(e) =>
                    setForm({ ...form, rating: Number(e.target.value) })
                  }
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Délai livraison (j)</label>
                <Input
                  type="number"
                  min={1}
                  value={form.deliveryDays ?? 7}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      deliveryDays: Number(e.target.value) || 7,
                    })
                  }
                  className="mt-1"
                />
              </div>
            </div>
            <div>
              <label className="flex items-center gap-1 text-sm font-medium">
                <Mail className="h-3.5 w-3.5" /> Email
              </label>
              <Input
                type="email"
                value={form.contactEmail ?? ""}
                onChange={(e) =>
                  setForm({ ...form, contactEmail: e.target.value })
                }
                className="mt-1"
              />
            </div>
            <div>
              <label className="flex items-center gap-1 text-sm font-medium">
                <Phone className="h-3.5 w-3.5" /> Téléphone
              </label>
              <Input
                value={form.contactPhone ?? ""}
                onChange={(e) =>
                  setForm({ ...form, contactPhone: e.target.value })
                }
                className="mt-1"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDialogOpen(false)}
                className="flex-1 rounded-lg py-2.5 text-sm text-gray-600 hover:bg-gray-100"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 py-2.5 text-sm font-medium text-white disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Enregistrer
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
