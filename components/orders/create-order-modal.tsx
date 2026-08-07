"use client"

import { useEffect, useState } from "react"
import { Loader2, Minus, Plus } from "lucide-react"
import Link from "next/link"
import toast from "react-hot-toast"
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogContent,
} from "@/components/ui/dialog"
import { Select } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { createOrder } from "@/lib/order-service"
import { getSuppliers } from "@/lib/supplier-service"
import { calculateOrderCost } from "@/lib/dapi-service"
import type { Product, Supplier } from "@/types"
import { USER_MSG } from "@/lib/user-errors"

interface CreateOrderModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  products: Product[]
  onCreated: () => void
}

function minDeliveryDate(): string {
  const d = new Date()
  d.setDate(d.getDate() + 3)
  return d.toISOString().slice(0, 10)
}

const labelClass = "text-sm font-medium text-foreground"

export function CreateOrderModal({
  open,
  onOpenChange,
  products,
  onCreated,
}: CreateOrderModalProps) {
  const defaultProductId = products[0] ? String(products[0].id) : ""
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [productId, setProductId] = useState(defaultProductId)
  const [supplierId, setSupplierId] = useState("")
  const [quantity, setQuantity] = useState(50)
  const [deliveryDate, setDeliveryDate] = useState(minDeliveryDate())
  const [notes, setNotes] = useState("")
  const [cost, setCost] = useState({ unitCost: 0, totalCost: 0, currency: "XAF" })
  const [submitting, setSubmitting] = useState(false)

  const selectedProduct = products.find((p) => String(p.id) === productId)

  function handleOpenChange(next: boolean) {
    if (next) {
      setProductId(products[0] ? String(products[0].id) : "")
      setQuantity(50)
      setDeliveryDate(minDeliveryDate())
      setNotes("")
    }
    onOpenChange(next)
  }

  useEffect(() => {
    if (!open) return
    let cancelled = false
    getSuppliers(true)
      .then((list) => {
        if (cancelled) return
        setSuppliers(list)
        if (list[0]) setSupplierId(String(list[0].id))
      })
      .catch(() => toast.error("Impossible de charger les fournisseurs."))
    return () => {
      cancelled = true
    }
  }, [open])

  useEffect(() => {
    if (!open || !productId || quantity <= 0) return
    let cancelled = false
    calculateOrderCost(Number(productId), quantity).then((result) => {
      if (!cancelled) setCost(result)
    })
    return () => {
      cancelled = true
    }
  }, [open, productId, quantity])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedProduct || !supplierId) {
      toast.error("Sélectionnez un produit et un fournisseur.")
      return
    }
    if (!Number.isFinite(quantity) || quantity < 1) {
      toast.error("La quantité doit être supérieure à 0.")
      return
    }
    if (!deliveryDate) {
      toast.error("Veuillez sélectionner une date de livraison.")
      return
    }
    setSubmitting(true)
    const result = await createOrder({
      productId: selectedProduct.id,
      warehouseId: selectedProduct.warehouseId,
      supplierId: Number(supplierId),
      quantity,
      expectedDelivery: deliveryDate,
      notes: notes || undefined,
    })
    setSubmitting(false)
    if (result.success) {
      toast.success("Commande créée.")
      onCreated()
      onOpenChange(false)
    } else {
      toast.error(USER_MSG.create)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogHeader>
        <DialogTitle>Nouvelle commande fournisseur</DialogTitle>
      </DialogHeader>
      <DialogContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className={labelClass}>Produit</label>
            <Select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="mt-1"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {p.warehouseName ?? `Entrepôt #${p.warehouseId}`}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className={labelClass}>Fournisseur</label>
            {suppliers.length === 0 ? (
              <p className="mt-1 text-sm text-warning">
                Aucun fournisseur actif.{" "}
                <Link href="/manage/suppliers" className="underline">
                  Ajoutez-en un
                </Link>
              </p>
            ) : (
              <Select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="mt-1"
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} — ★ {s.rating} — {s.location ?? "—"}
                  </option>
                ))}
              </Select>
            )}
          </div>

          <div>
            <label className={labelClass}>Quantité</label>
            <div className="mt-1 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="rounded-lg border border-border p-2 hover:bg-muted"
              >
                <Minus className="h-4 w-4" />
              </button>
              <Input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value) || 1)}
                className="text-center"
              />
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="rounded-lg border border-border p-2 hover:bg-muted"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-muted p-3 text-sm">
            <p>
              Coût estimé :{" "}
              <span className="font-semibold text-primary">
                {cost.totalCost.toLocaleString("fr-FR")} {cost.currency}
              </span>
            </p>
          </div>

          <div>
            <label className={labelClass}>Livraison souhaitée</label>
            <Input
              type="date"
              min={minDeliveryDate()}
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              className="mt-1"
            />
          </div>

          <div>
            <label className={labelClass}>Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="mt-1 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-ring/30"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="scr-btn scr-btn--ghost flex-1"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={
                submitting ||
                suppliers.length === 0 ||
                quantity < 1 ||
                !deliveryDate
              }
              className="scr-btn scr-btn--primary flex flex-1 disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Créer la commande
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
