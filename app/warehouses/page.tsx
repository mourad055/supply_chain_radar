"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { motion, AnimatePresence } from "framer-motion"
import {
  Building2,
  Sparkles,
  Loader2,
  Plus,
  Bell,
  MapPin,
  Pencil,
  Trash2,
  LayoutGrid,
  List,
} from "lucide-react"
import toast from "react-hot-toast"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogContent,
} from "@/components/ui/dialog"
import {
  StatusBadge,
  warehouseStatusVariant,
} from "@/components/shared/status-badge"
import { EmptyState } from "@/components/shared/empty-state"
import { WarehouseGridSkeleton } from "@/components/shared/skeletons"
import { useProducts } from "@/lib/hooks/useSupabase"
import { useAuth } from "@/lib/hooks/useAuth"
import {
  getWarehouses,
  createWarehouse,
  updateWarehouse,
  deleteWarehouse,
  getActiveAlertCountByWarehouse,
} from "@/lib/queries"
import type {
  Warehouse,
  Product,
  WarehouseAnalysisResponse,
  ApiResult,
} from "@/types"
import { cn } from "@/lib/utils"
import { USER_MSG, logError } from "@/lib/user-errors"
import { warehouseCardImage } from "@/lib/images"

type StatusFilter = "all" | Warehouse["status"]

const STATUS_LABEL: Record<Warehouse["status"], string> = {
  nominal: "Nominal",
  warning: "Attention",
  critical: "Critique",
}

function fillBarColor(rate: number): string {
  if (rate < 20) return "bg-danger"
  if (rate <= 50) return "bg-warning"
  return "bg-success"
}

const FILTER_PILLS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Tous" },
  { value: "nominal", label: "Nominal" },
  { value: "warning", label: "Attention" },
  { value: "critical", label: "Critique" },
]

function WarehouseCard({
  warehouse,
  products,
  alertCount,
  index,
  onEdit,
  onDelete,
  canManage,
}: {
  warehouse: Warehouse
  products: Product[]
  alertCount: number
  index: number
  onEdit: (w: Warehouse) => void
  onDelete: (w: Warehouse) => void
  canManage: boolean
}) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [analysis, setAnalysis] = useState<WarehouseAnalysisResponse | null>(
    null
  )

  const fillRate =
    warehouse.capacity > 0
      ? Math.min(
          100,
          Math.round((warehouse.currentStock / warehouse.capacity) * 100)
        )
      : 0

  async function handleAnalyze(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    setLoading(true)
    setError(null)
    setAnalysis(null)
    try {
      const response = await fetch("/api/analyze-warehouse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          warehouseName: warehouse.name,
          location: warehouse.location,
          fillRate,
          products: products.map((p) => ({
            name: p.name,
            quantity: p.quantity,
            threshold: p.threshold,
            unit: p.unit,
          })),
        }),
      })
      const json =
        (await response.json()) as ApiResult<WarehouseAnalysisResponse>
      if (!response.ok || !json.success || !json.data) {
        throw new Error(USER_MSG.ai)
      }
      setAnalysis(json.data)
    } catch (err) {
      logError("page", err); setError(USER_MSG.generic)
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: index * 0.06 }}
      whileHover={{ y: -3, transition: { duration: 0.2 } }}
      className="overflow-hidden rounded-xl bg-card ring-1 ring-border transition-all hover:shadow-md hover:ring-border dark:bg-card dark:ring-border"
    >
      <Link href={`/warehouses/${warehouse.id}`} className="block">
        <div className="relative h-28 overflow-hidden sm:h-36">
          <Image
            src={warehouseCardImage(index)}
            alt={warehouse.name}
            fill
            className="object-cover object-center"
            sizes="(max-width: 640px) 100vw, 33vw"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent dark:from-black/40" />
          <div className="absolute right-3 top-3">
            <StatusBadge
              variant={warehouseStatusVariant(warehouse.status)}
              label={STATUS_LABEL[warehouse.status]}
              onImage
              className="backdrop-blur-sm"
            />
          </div>
        </div>
        <div className="px-4 pb-4 pt-4 sm:px-5 sm:pt-5">
          <h3 className="text-base font-semibold text-foreground">
            {warehouse.name}
          </h3>
          <div className="mb-4 flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">{warehouse.location}</span>
          </div>
          <div>
            <div className="mb-1.5 flex justify-between text-xs">
              <span className="text-muted-foreground">Remplissage</span>
              <span className="font-semibold text-foreground dark:text-muted-foreground">
                {fillRate}%
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted dark:bg-muted">
              <motion.div
                className={cn("h-full rounded-full", fillBarColor(fillRate))}
                initial={{ width: 0 }}
                animate={{ width: `${fillRate}%` }}
                transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }}
              />
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-border pt-4 dark:border-border">
            <div className="rounded-lg bg-muted p-2 text-center dark:bg-muted/50">
              <p className="text-sm font-semibold text-foreground">
                {warehouse.currentStock.toLocaleString("fr-FR")}
              </p>
              <p className="text-xs text-muted-foreground">Stock</p>
            </div>
            <div className="rounded-lg bg-muted p-2 text-center dark:bg-muted/50">
              <p className="text-sm font-semibold text-foreground">
                {warehouse.capacity.toLocaleString("fr-FR")}
              </p>
              <p className="text-xs text-muted-foreground">Capacité</p>
            </div>
          </div>
          {alertCount > 0 ? (
            <p className="mt-3 flex items-center gap-1 text-xs text-danger">
              <Bell className="h-3.5 w-3.5" />
              {alertCount} alerte{alertCount > 1 ? "s" : ""}
            </p>
          ) : null}
        </div>
      </Link>

      <div className="flex gap-2 border-t border-border px-4 py-3 sm:px-5 dark:border-border">
        <button
          type="button"
          onClick={handleAnalyze}
          disabled={loading}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-muted py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-60 dark:bg-muted dark:text-muted-foreground"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4 text-indigo-600" />
          )}
          Analyse IA
        </button>
        {canManage ? (
          <>
            <button
              type="button"
              onClick={() => onEdit(warehouse)}
              className="rounded-lg p-2 text-muted-foreground hover:bg-muted dark:hover:bg-muted"
              aria-label="Modifier"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(warehouse)}
              className="rounded-lg p-2 text-danger hover:bg-danger/10 dark:hover:bg-danger/10"
              aria-label="Supprimer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </>
        ) : null}
      </div>

      {error ? (
        <p className="px-5 pb-3 text-sm text-danger">{error}</p>
      ) : null}
      <AnimatePresence>
        {analysis ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden px-5 pb-4"
          >
            <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground dark:bg-muted dark:text-muted-foreground">
              {analysis.resume}
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.div>
  )
}

export default function WarehousesPage() {
  const { profile } = useAuth()
  const { data: products } = useProducts()
  const [warehouses, setWarehouses] = useState<Warehouse[]>([])
  const [alertCounts, setAlertCounts] = useState<Map<number, number>>(new Map())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [viewGrid, setViewGrid] = useState(true)

  const [createOpen, setCreateOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [editTarget, setEditTarget] = useState<Warehouse | null>(null)
  const [editing, setEditing] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Warehouse | null>(null)
  const [deleting, setDeleting] = useState(false)

  const canManage = profile?.role === "admin" || profile?.role === "manager"

  const productsByWarehouse = useMemo(() => {
    const map = new Map<number, Product[]>()
    for (const product of products) {
      const list = map.get(product.warehouseId) ?? []
      list.push(product)
      map.set(product.warehouseId, list)
    }
    return map
  }, [products])

  const filtered = useMemo(
    () =>
      statusFilter === "all"
        ? warehouses
        : warehouses.filter((w) => w.status === statusFilter),
    [warehouses, statusFilter]
  )

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [list, counts] = await Promise.all([
        getWarehouses(),
        getActiveAlertCountByWarehouse(),
      ])
      setWarehouses(list)
      setAlertCounts(counts)
    } catch (err) {
      logError("page", err); setError(USER_MSG.load)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    Promise.all([getWarehouses(), getActiveAlertCountByWarehouse()])
      .then(([list, counts]) => {
        if (cancelled) return
        setWarehouses(list)
        setAlertCounts(counts)
        setError(null)
      })
      .catch((err) => {
        if (!cancelled)
          logError("page", err); setError(USER_MSG.load)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function handleEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!editTarget) return
    const form = new FormData(e.currentTarget)
    setEditing(true)
    try {
      await updateWarehouse(editTarget.id, {
        name: (form.get("name") as string).trim(),
        location: (form.get("location") as string).trim(),
        capacity: Number(form.get("capacity")),
      })
      toast.success("Entrepôt mis à jour")
      setEditTarget(null)
      await load()
    } catch (err) {
      logError("warehouses-update", err)
      toast.error(USER_MSG.update)
    } finally {
      setEditing(false)
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteWarehouse(deleteTarget.id)
      toast.success("Entrepôt supprimé")
      setDeleteTarget(null)
      await load()
    } catch (err) {
      logError("warehouses-delete", err)
      toast.error(USER_MSG.delete)
    } finally {
      setDeleting(false)
    }
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const name = (form.get("name") as string).trim()
    const location = (form.get("location") as string).trim()
    const capacity = Number(form.get("capacity"))
    if (!name || !location || !capacity || capacity <= 0) {
      toast.error("Tous les champs sont requis (capacité > 0).")
      return
    }
    setCreating(true)
    try {
      await createWarehouse({ name, location, capacity })
      toast.success("Entrepôt créé")
      setCreateOpen(false)
      await load()
    } catch (err) {
      logError("warehouses-create", err)
      toast.error(USER_MSG.create)
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 dark:bg-primary/15">
            <Building2 className="h-6 w-6 text-primary" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-foreground sm:text-2xl text-foreground">
              Entrepôts
            </h1>
            <p className="text-sm text-muted-foreground">
              {warehouses.length} site{warehouses.length !== 1 ? "s" : ""} actif
              {warehouses.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
          <div className="hidden rounded-lg bg-muted p-1 sm:flex dark:bg-muted">
            <button
              type="button"
              onClick={() => setViewGrid(true)}
              className={cn(
                "rounded-md p-2",
                viewGrid ? "bg-card shadow-sm dark:bg-card" : "text-muted-foreground"
              )}
              aria-label="Vue grille"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewGrid(false)}
              className={cn(
                "rounded-md p-2",
                !viewGrid ? "bg-card shadow-sm dark:bg-card" : "text-muted-foreground"
              )}
              aria-label="Vue liste"
            >
              <List className="h-4 w-4" />
            </button>
          </div>
          {canManage ? (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-colors duration-150 hover:bg-primary/90 sm:w-auto"
            >
              <Plus className="h-4 w-4" />
              Ajouter
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTER_PILLS.map((pill) => (
          <button
            key={pill.value}
            type="button"
            onClick={() => setStatusFilter(pill.value)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-150",
              statusFilter === pill.value
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground dark:hover:bg-muted"
            )}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {error ? (
        <div className="rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      ) : loading ? (
        <WarehouseGridSkeleton />
      ) : filtered.length === 0 ? (
        <EmptyState
          image="/illustrations/empty-warehouses.svg"
          alt="Aucun entrepôt"
          title="Aucun entrepôt"
          description="Aucun site ne correspond à ce filtre."
          action={
            canManage ? (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                <Plus className="h-4 w-4" />
                Ajouter un entrepôt
              </button>
            ) : undefined
          }
        />
      ) : viewGrid ? (
        <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {filtered.map((warehouse, index) => (
            <WarehouseCard
              key={warehouse.id}
              warehouse={warehouse}
              products={productsByWarehouse.get(warehouse.id) ?? []}
              alertCount={alertCounts.get(warehouse.id) ?? 0}
              index={index}
              canManage={canManage}
              onEdit={setEditTarget}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((warehouse, index) => (
            <WarehouseCard
              key={warehouse.id}
              warehouse={warehouse}
              products={productsByWarehouse.get(warehouse.id) ?? []}
              alertCount={alertCounts.get(warehouse.id) ?? 0}
              index={index}
              canManage={canManage}
              onEdit={setEditTarget}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      {/* Dialogs — inchangés côté logique */}
      <Dialog open={editTarget !== null} onOpenChange={() => setEditTarget(null)}>
        <DialogHeader>
          <DialogTitle>Modifier l&apos;entrepôt</DialogTitle>
        </DialogHeader>
        <DialogContent>
          {editTarget ? (
            <form onSubmit={handleEdit} className="flex flex-col gap-4">
              <div>
                <label className="text-sm font-medium text-foreground">Nom</label>
                <Input name="name" required defaultValue={editTarget.name} className="mt-1" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Localisation</label>
                <Input name="location" required defaultValue={editTarget.location} className="mt-1" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Capacité</label>
                <Input name="capacity" type="number" min={1} required defaultValue={editTarget.capacity} className="mt-1" />
              </div>
              <button
                type="submit"
                disabled={editing}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
              >
                {editing ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Enregistrer
              </button>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={deleteTarget !== null} onOpenChange={() => setDeleteTarget(null)}>
        <DialogHeader>
          <DialogTitle>Supprimer l&apos;entrepôt</DialogTitle>
        </DialogHeader>
        <DialogContent>
          {deleteTarget ? (
            <div className="flex flex-col gap-5">
              <p className="text-sm text-muted-foreground">
                Supprimer <strong>{deleteTarget.name}</strong> ?
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="flex-1 rounded-lg bg-card px-4 py-2 text-sm font-medium text-foreground ring-1 ring-border hover:bg-muted"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-danger/10 px-4 py-2 text-sm font-medium text-danger hover:bg-danger/15 disabled:opacity-60"
                >
                  {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Supprimer
                </button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogHeader>
          <DialogTitle>Ajouter un entrepôt</DialogTitle>
        </DialogHeader>
        <DialogContent>
          <form onSubmit={handleCreate} className="flex flex-col gap-4">
            <div>
              <label className="text-sm font-medium text-foreground">Nom</label>
              <Input name="name" required placeholder="Ex: Douala Port" className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Localisation</label>
              <Input name="location" required placeholder="Ex: Douala" className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Capacité</label>
              <Input name="capacity" type="number" min={1} required className="mt-1" />
            </div>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            >
              {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Créer l&apos;entrepôt
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
