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
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Produit
            </label>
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
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Fournisseur
            </label>
            {suppliers.length === 0 ? (
              <p className="mt-1 text-sm text-amber-600">
                Aucun fournisseur actif.{" "}
                <Link href="/suppliers" className="underline">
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
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Quantité
            </label>
            <div className="mt-1 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="rounded-lg border p-2 hover:bg-gray-50 dark:hover:bg-gray-800"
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
                className="rounded-lg border p-2 hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="rounded-lg bg-gray-50 p-3 text-sm dark:bg-gray-800">
            <p>
              Coût estimé :{" "}
              <span className="font-semibold text-emerald-700">
                {cost.totalCost.toLocaleString("fr-FR")} {cost.currency}
              </span>
            </p>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Livraison souhaitée
            </label>
            <Input
              type="date"
              min={minDeliveryDate()}
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              className="mt-1"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="mt-1 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="flex-1 rounded-lg px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-100"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={submitting || suppliers.length === 0}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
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
