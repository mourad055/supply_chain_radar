"use client"

import { useEffect, useState } from "react"
import { Loader2, Minus, Plus } from "lucide-react"
import toast from "react-hot-toast"
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogContent,
} from "@/components/ui/dialog"
import { Select } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { createOrder, getSuppliers } from "@/lib/order-service"
import { calculateOrderCost } from "@/lib/dapi-service"
import { getProductById } from "@/lib/queries"
import type { PredictResult } from "@/lib/predict-service"
import type { Supplier } from "@/types"
import { USER_MSG } from "@/lib/user-errors"
import { cn } from "@/lib/utils"

interface QuickOrderModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  productId: number
  productName: string
  warehouseName: string
  suggestedQuantity: number
  prediction: PredictResult
}

function minDeliveryDate(): string {
  const d = new Date()
  d.setDate(d.getDate() + 3)
  return d.toISOString().slice(0, 10)
}

export function QuickOrderModal({
  open,
  onOpenChange,
  productId,
  productName,
  warehouseName,
  suggestedQuantity,
  prediction,
}: QuickOrderModalProps) {
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [supplierId, setSupplierId] = useState<string>("")
  const [quantity, setQuantity] = useState(suggestedQuantity)
  const [deliveryDate, setDeliveryDate] = useState(minDeliveryDate())
  const [notes, setNotes] = useState("")
  const [warehouseId, setWarehouseId] = useState<number | null>(null)
  const [cost, setCost] = useState({ unitCost: 0, totalCost: 0, currency: "XAF" })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    getSuppliers().then((list) => {
      setSuppliers(list)
      if (list[0]) setSupplierId(String(list[0].id))
    })
    getProductById(productId).then((p) => {
      if (p) setWarehouseId(p.warehouseId)
    })
  }, [open, productId])

  useEffect(() => {
    if (!open || quantity <= 0) return
    let cancelled = false
    calculateOrderCost(productId, quantity).then((result) => {
      if (!cancelled) setCost(result)
    })
    return () => {
      cancelled = true
    }
  }, [open, quantity, productId])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!warehouseId || !supplierId) {
      toast.error("Fournisseur ou entrepôt manquant.")
      return
    }
    setSubmitting(true)
    const result = await createOrder({
      productId,
      warehouseId,
      supplierId: Number(supplierId),
      quantity,
      expectedDelivery: deliveryDate,
      notes: notes || undefined,
      predicted: prediction.urgencyLevel !== "normal",
    })
    setSubmitting(false)
    if (result.success) {
      toast.success("Commande créée avec succès.")
      onOpenChange(false)
    } else {
      toast.error(USER_MSG.create)
    }
  }

  const daysLabel =
    prediction.daysUntilStockout === Infinity
      ? "∞"
      : String(prediction.daysUntilStockout)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader>
        <DialogTitle className="flex flex-wrap items-center gap-2">
          Commander : {productName}
          {prediction.urgencyLevel === "critique" ? (
            <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs text-white">
              Urgent
            </span>
          ) : null}
        </DialogTitle>
      </DialogHeader>
      <DialogContent>
        <form
          key={open ? `${productId}-${suggestedQuantity}` : "closed"}
          onSubmit={handleSubmit}
          className="flex max-h-[70vh] flex-col gap-4 overflow-y-auto"
        >
          <div className="rounded-xl bg-amber-50 p-4 dark:bg-amber-950/30">
            <p className="mb-2 text-xs font-medium text-amber-800 dark:text-amber-400">
              Résumé prédiction — {warehouseName}
            </p>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="text-lg font-bold text-gray-900 dark:text-white">
                  {daysLabel}
                </p>
                <p className="text-[10px] text-gray-500">jours restants</p>
              </div>
              <div>
                <p className="text-lg font-bold text-gray-900 dark:text-white">
                  {prediction.dailyConsumption}
                </p>
                <p className="text-[10px] text-gray-500">unités/jour</p>
              </div>
              <div>
                <p className="text-lg font-bold text-gray-900 dark:text-white">
                  {prediction.confidenceScore}%
                </p>
                <div className="mx-auto mt-1 h-1.5 w-full max-w-[60px] overflow-hidden rounded-full bg-gray-200">
                  <div
                    className={cn(
                      "h-full rounded-full",
                      prediction.confidenceScore >= 70
                        ? "bg-emerald-500"
                        : "bg-amber-500"
                    )}
                    style={{ width: `${prediction.confidenceScore}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Fournisseur</label>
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
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Quantité</label>
            <p className="text-xs text-gray-400">
              Quantité suggérée : {suggestedQuantity} unités
            </p>
            <div className="mt-1 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="rounded-lg border p-2 hover:bg-gray-50"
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
                className="rounded-lg border p-2 hover:bg-gray-50"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="rounded-lg bg-gray-50 p-3 text-sm dark:bg-gray-800">
            <p>
              Prix unitaire :{" "}
              <span className="font-semibold">
                {cost.unitCost.toLocaleString("fr-FR")} {cost.currency}
              </span>
            </p>
            <p className="mt-1">
              Coût total estimé :{" "}
              <span className="font-semibold text-emerald-700">
                {cost.totalCost.toLocaleString("fr-FR")} {cost.currency}
              </span>
            </p>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">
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
            <label className="text-sm font-medium text-gray-700">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="mt-1 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
              placeholder="Instructions optionnelles…"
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
              disabled={submitting}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Commander maintenant
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
