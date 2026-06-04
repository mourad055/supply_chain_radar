"use client"

import { useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { motion, AnimatePresence } from "framer-motion"
import {
  ArrowLeft,
  Boxes,
  Gauge,
  Package,
  Bell,
  Sparkles,
  Loader2,
  Plus,
  ArrowDownCircle,
  ArrowUpCircle,
  Pencil,
  Trash2,
  MapPin,
} from "lucide-react"
import toast from "react-hot-toast"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/shared/empty-state"
import {
  StatusBadge,
  warehouseStatusVariant,
} from "@/components/shared/status-badge"
import { Select } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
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
import { useWarehouseDetail } from "@/lib/hooks/useSupabase"
import { useAuth } from "@/lib/hooks/useAuth"
import { addStockMovement, updateWarehouse, deleteWarehouse } from "@/lib/queries"
import type {
  Product,
  WarehouseAnalysisResponse,
  ApiResult,
  Warehouse,
} from "@/types"
import { USER_MSG, logError } from "@/lib/user-errors"
import { WarehouseSmartActions } from "@/components/warehouses/warehouse-smart-actions"

const STATUS_LABEL: Record<Warehouse["status"], string> = {
  nominal: "Nominal",
  warning: "Attention",
  critical: "Critique",
}

const ANALYSIS_BADGE: Record<
  WarehouseAnalysisResponse["etatGeneral"],
  string
> = {
  bon: "border-success/30 bg-success/15 text-success",
  moyen: "border-warning/30 bg-warning/15 text-warning",
  critique: "border-danger/30 bg-danger/15 text-danger",
}

// Statut d'un produit selon quantité / seuil.
function productStatus(p: Product): { label: string; variant: "nominal" | "warning" | "critical" } {
  if (p.quantity <= p.threshold)
    return { label: "Critique", variant: "critical" }
  if (p.quantity <= p.threshold * 1.5)
    return { label: "Faible", variant: "warning" }
  return { label: "OK", variant: "nominal" }
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function StatTile({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: typeof Boxes
  label: string
  value: string
  color: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="rounded-xl border border-border bg-card p-4 shadow-sm dark:shadow-none"
    >
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icon className={`h-4 w-4 ${color}`} />
        <span className="text-sm">{label}</span>
      </div>
      <p className="mt-2 text-2xl font-bold text-foreground">{value}</p>
    </motion.div>
  )
}

export default function WarehouseDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const id = Number(params.id)

  const { profile } = useAuth()
  const { data, loading, error, refresh } = useWarehouseDetail(id)
  const { warehouse, stats, products, movements } = data

  const canManage = profile?.role === "admin" || profile?.role === "manager"

  const [movementOpen, setMovementOpen] = useState(false)
  const [savingMovement, setSavingMovement] = useState(false)

  const [editOpen, setEditOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const [analyzing, setAnalyzing] = useState(false)
  const [analysisError, setAnalysisError] = useState<string | null>(null)
  const [analysis, setAnalysis] = useState<WarehouseAnalysisResponse | null>(
    null
  )

  async function handleEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!warehouse) return
    const form = new FormData(e.currentTarget)
    setEditing(true)
    try {
      await updateWarehouse(id, {
        name: (form.get("name") as string).trim(),
        location: (form.get("location") as string).trim(),
        capacity: Number(form.get("capacity")),
      })
      toast.success("Entrepôt mis à jour")
      setEditOpen(false)
      refresh()
    } catch (err) {
      logError("warehouse-detail-update", err)
      toast.error(USER_MSG.update)
    } finally {
      setEditing(false)
    }
  }

  async function handleDelete() {
    setDeleting(true)
    try {
      await deleteWarehouse(id)
      toast.success("Entrepôt supprimé")
      router.push("/warehouses")
    } catch (err) {
      logError("warehouse-detail-delete", err)
      toast.error(USER_MSG.delete)
      setDeleting(false)
    }
  }

  async function handleAddMovement(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const productId = Number(form.get("productId"))
    const type = form.get("type") as "in" | "out"
    const quantity = Number(form.get("quantity"))
    const note = (form.get("note") as string) || undefined

    if (!productId || !quantity || quantity <= 0) {
      toast.error("Produit et quantité valides requis.")
      return
    }

    setSavingMovement(true)
    try {
      await addStockMovement(productId, type, quantity, note)
      toast.success("Mouvement enregistré")
      setMovementOpen(false)
      refresh()
    } catch (err) {
      logError("warehouse-detail-movement", err)
      toast.error(USER_MSG.save)
    } finally {
      setSavingMovement(false)
    }
  }

  async function handleAnalyze() {
    if (!warehouse || !stats) return
    setAnalyzing(true)
    setAnalysisError(null)
    setAnalysis(null)
    try {
      const response = await fetch("/api/analyze-warehouse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          warehouseName: warehouse.name,
          location: warehouse.location,
          fillRate: stats.fillRate,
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
      logError("warehouse-detail", err)
      setAnalysisError(USER_MSG.ai)
    } finally {
      setAnalyzing(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (error || !warehouse || !stats) {
    return (
      <div className="flex flex-col gap-4">
        <Link
          href="/warehouses"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux entrepôts
        </Link>
        <div className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
          {error ?? "Entrepôt introuvable."}
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <Link
          href="/warehouses"
          className="inline-flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux entrepôts
        </Link>

        <div className="relative mb-6 h-40 overflow-hidden rounded-xl sm:h-52">
          <Image
            src="/images/warehouse-2.jpg"
            alt={warehouse.name}
            fill
            className="object-cover object-center"
            sizes="100vw"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-gray-900/80 via-gray-900/20 to-transparent dark:from-gray-950/90" />
          <div className="absolute bottom-0 flex w-full items-end justify-between px-4 pb-4 sm:px-6 sm:pb-6">
            <div>
              <h1 className="text-xl font-bold text-white sm:text-2xl">
                {warehouse.name}
              </h1>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-gray-300">
                <MapPin className="h-4 w-4 text-emerald-400" />
                {warehouse.location}
              </p>
            </div>
            <StatusBadge
              variant={warehouseStatusVariant(warehouse.status)}
              label={STATUS_LABEL[warehouse.status]}
              onImage
              className="shrink-0 bg-white/20 text-white ring-white/30"
            />
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={analyzing}
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-60"
            >
              {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-accent" />}
              {analyzing ? "Analyse..." : "Analyse IA"}
            </button>
            {canManage && (
              <>
                <button
                  type="button"
                  onClick={() => setMovementOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:opacity-90"
                >
                  <Plus className="h-4 w-4" />
                  Mouvement de stock
                </button>
                <button
                  type="button"
                  onClick={() => setEditOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  <Pencil className="h-4 w-4" />
                  Modifier
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-danger/40 px-3 py-2 text-sm font-medium text-danger transition-colors hover:bg-danger/15"
                >
                  <Trash2 className="h-4 w-4" />
                  Supprimer
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* KPIs entrepôt */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatTile
          icon={Boxes}
          label="Capacité"
          value={stats.capacity.toLocaleString("fr-FR")}
          color="text-primary"
        />
        <StatTile
          icon={Gauge}
          label="Stock actuel"
          value={`${stats.currentStock.toLocaleString("fr-FR")} (${stats.fillRate}%)`}
          color="text-success"
        />
        <StatTile
          icon={Package}
          label="Produits"
          value={String(stats.productsCount)}
          color="text-warning"
        />
        <StatTile
          icon={Bell}
          label="Alertes actives"
          value={String(stats.activeAlerts)}
          color="text-danger"
        />
      </div>

      {/* Jauge de remplissage */}
      <Card>
        <CardContent className="p-5">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Taux de remplissage</span>
            <span className="font-medium text-foreground">{stats.fillRate}%</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
            <motion.div
              className="h-full rounded-full bg-primary"
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, stats.fillRate)}%` }}
              transition={{ duration: 0.7 }}
            />
          </div>
        </CardContent>
      </Card>

      <WarehouseSmartActions warehouseId={id} products={products} />

      {/* Résultat analyse IA */}
      {analysisError ? (
        <div className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
          {analysisError}
        </div>
      ) : null}
      <AnimatePresence>
        {analysis ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle>Analyse IA</CardTitle>
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${ANALYSIS_BADGE[analysis.etatGeneral]}`}
                >
                  {analysis.etatGeneral}
                </span>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <p className="text-sm text-foreground/90">{analysis.resume}</p>
                {analysis.pointsCritiques.length > 0 ? (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-danger">
                      Points critiques
                    </p>
                    <ul className="mt-1 list-inside list-disc text-sm text-muted-foreground">
                      {analysis.pointsCritiques.map((p, i) => (
                        <li key={i}>{p}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {analysis.recommandations.length > 0 ? (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-success">
                      Recommandations
                    </p>
                    <ul className="mt-1 list-inside list-disc text-sm text-muted-foreground">
                      {analysis.recommandations.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Produits */}
      <Card>
        <CardHeader>
          <CardTitle>Produits ({products.length})</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {products.length === 0 ? (
            <EmptyState
              image="/illustrations/empty-box.svg"
              alt="Aucun produit"
              title="Aucun produit"
              description="Cet entrepôt ne contient encore aucun produit."
            />
          ) : (
            <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <Table className="min-w-0 sm:min-w-[480px] lg:min-w-[500px]">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Produit</TableHead>
                  <TableHead>Quantité</TableHead>
                  <TableHead>Seuil</TableHead>
                  <TableHead>Unité</TableHead>
                  <TableHead>Statut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((p, index) => {
                  const status = productStatus(p)
                  return (
                    <motion.tr
                      key={p.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: index * 0.04 }}
                      className="border-b border-border/60 transition-colors hover:bg-muted/60"
                    >
                      <TableCell className="font-medium text-foreground">
                        {p.name}
                      </TableCell>
                      <TableCell>{p.quantity}</TableCell>
                      <TableCell>{p.threshold}</TableCell>
                      <TableCell>{p.unit}</TableCell>
                      <TableCell>
                        <Badge variant={status.variant}>{status.label}</Badge>
                      </TableCell>
                    </motion.tr>
                  )
                })}
              </TableBody>
            </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Historique des mouvements */}
      <Card>
        <CardHeader>
          <CardTitle>Derniers mouvements</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 px-4 pt-0 sm:px-6">
          {movements.length === 0 ? (
            <EmptyState
              image="/illustrations/empty-box.svg"
              alt="Aucun mouvement"
              title="Aucun mouvement enregistré"
              description="L'historique des entrées et sorties s'affichera ici."
            />
          ) : (
            movements.map((m, index) => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2, delay: index * 0.04 }}
                className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 p-3"
              >
                {m.type === "in" ? (
                  <ArrowDownCircle className="h-5 w-5 shrink-0 text-success" />
                ) : (
                  <ArrowUpCircle className="h-5 w-5 shrink-0 text-danger" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-foreground">
                    {m.productName ?? `Produit #${m.productId}`}
                    {m.note ? (
                      <span className="text-muted-foreground"> — {m.note}</span>
                    ) : null}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDateTime(m.createdAt)}
                  </p>
                </div>
                <span
                  className={`text-sm font-semibold ${m.type === "in" ? "text-success" : "text-danger"}`}
                >
                  {m.type === "in" ? "+" : "-"}
                  {m.quantity}
                </span>
              </motion.div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Dialog modifier entrepôt */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogHeader>
          <DialogTitle>Modifier l&apos;entrepôt</DialogTitle>
        </DialogHeader>
        <DialogContent>
          {warehouse ? (
            <form onSubmit={handleEdit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-foreground/80">Nom</label>
                <Input name="name" required defaultValue={warehouse.name} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-foreground/80">Localisation</label>
                <Input name="location" required defaultValue={warehouse.location} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-foreground/80">Capacité</label>
                <Input name="capacity" type="number" min={1} required defaultValue={warehouse.capacity} />
              </div>
              <button
                type="submit"
                disabled={editing}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:opacity-90 disabled:opacity-60"
              >
                {editing ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Enregistrer
              </button>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Dialog supprimer entrepôt */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogHeader>
          <DialogTitle>Supprimer l&apos;entrepôt</DialogTitle>
        </DialogHeader>
        <DialogContent>
          <div className="flex flex-col gap-5">
            <p className="text-sm text-foreground/90">
              Supprimer définitivement{" "}
              <span className="font-semibold text-foreground">{warehouse?.name}</span>{" "}
              ? Les produits et alertes associés seront aussi supprimés.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteOpen(false)}
                className="flex-1 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground/80 transition-colors hover:bg-muted"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-danger px-4 py-2 text-sm font-medium text-background transition-colors hover:opacity-90 disabled:opacity-60"
              >
                {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                Supprimer
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog mouvement de stock */}
      <Dialog open={movementOpen} onOpenChange={setMovementOpen}>
        <DialogHeader>
          <DialogTitle>Ajouter un mouvement de stock</DialogTitle>
        </DialogHeader>
        <DialogContent>
          <form onSubmit={handleAddMovement} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground/80">
                Produit
              </label>
              <Select name="productId" required defaultValue="">
                <option value="" disabled>
                  Sélectionner un produit
                </option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.quantity} {p.unit})
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground/80">Type</label>
              <Select name="type" defaultValue="in">
                <option value="in">Entrée (+)</option>
                <option value="out">Sortie (-)</option>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground/80">
                Quantité
              </label>
              <Input name="quantity" type="number" min={1} required />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground/80">
                Note (optionnel)
              </label>
              <Input name="note" type="text" placeholder="Ex: livraison fournisseur" />
            </div>

            <button
              type="submit"
              disabled={savingMovement || products.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:opacity-90 disabled:opacity-60"
            >
              {savingMovement ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              Enregistrer
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
