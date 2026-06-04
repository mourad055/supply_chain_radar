"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { ShoppingCart, Loader2, ChevronDown, Plus } from "lucide-react"
import toast from "react-hot-toast"
import { DataTable, type DataTableColumn } from "@/components/shared/data-table"
import { SidePanel } from "@/components/shared/side-panel"
import { CreateOrderModal } from "@/components/orders/create-order-modal"
import {
  SmartDecisionsHistory,
  TransfersTab,
} from "@/components/orders/orders-smart-sections"
import { useAuth } from "@/lib/hooks/useAuth"
import { USER_MSG, logError } from "@/lib/user-errors"
import { getOrders, updateOrderStatus } from "@/lib/order-service"
import { useProducts } from "@/lib/hooks/useSupabase"
import type { OrderStatus, PurchaseOrder } from "@/types"
import { cn } from "@/lib/utils"

const STATUS_TABS: { value: OrderStatus | "all"; label: string }[] = [
  { value: "all", label: "Toutes" },
  { value: "pending", label: "En attente" },
  { value: "confirmed", label: "Confirmées" },
  { value: "shipped", label: "En transit" },
  { value: "delivered", label: "Livrées" },
]

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "En attente",
  confirmed: "Confirmée",
  shipped: "En transit",
  delivered: "Livrée",
  cancelled: "Annulée",
}

const STATUS_BADGE: Record<OrderStatus, string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-600/20",
  confirmed: "bg-blue-50 text-blue-700 ring-blue-600/20",
  shipped: "bg-purple-50 text-purple-700 ring-purple-600/20",
  delivered: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  cancelled: "bg-red-50 text-red-700 ring-red-600/20",
}

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  pending: "confirmed",
  confirmed: "shipped",
  shipped: "delivered",
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("fr-FR")
}

type PageView = "orders" | "transfers"

export default function OrdersPage() {
  const { profile } = useAuth()
  const { data: products } = useProducts()
  const [orders, setOrders] = useState<PurchaseOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pageView, setPageView] = useState<PageView>("orders")
  const [tab, setTab] = useState<OrderStatus | "all">("all")
  const canManage =
    profile?.role === "admin" || profile?.role === "manager"
  const [detail, setDetail] = useState<PurchaseOrder | null>(null)
  const [updating, setUpdating] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)

  const refreshOrders = useCallback(() => {
    setLoading(true)
    return getOrders(tab === "all" ? undefined : { status: tab })
      .then((list) => {
        setOrders(list)
        setError(null)
      })
      .catch((err) => {
        setOrders([])
        logError("orders-page", err)
        setError(USER_MSG.loadOrders)
      })
      .finally(() => setLoading(false))
  }, [tab])

  useEffect(() => {
    let cancelled = false

    getOrders(tab === "all" ? undefined : { status: tab })
      .then((list) => {
        if (cancelled) return
        setOrders(list)
        setError(null)
      })
      .catch((err) => {
        if (cancelled) return
        setOrders([])
        logError("orders-page", err)
        setError(USER_MSG.loadOrders)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [tab])

  const filtered = useMemo(() => {
    if (tab === "all") return orders
    return orders.filter((o) => o.status === tab)
  }, [orders, tab])

  const monthTotal = useMemo(() => {
    const now = new Date()
    return orders
      .filter((o) => {
        const d = new Date(o.createdAt)
        return (
          d.getMonth() === now.getMonth() &&
          d.getFullYear() === now.getFullYear() &&
          o.status !== "cancelled"
        )
      })
      .reduce((s, o) => s + o.totalCost, 0)
  }, [orders])

  const inProgress = orders.filter(
    (o) =>
      o.status === "pending" ||
      o.status === "confirmed" ||
      o.status === "shipped"
  ).length

  async function changeStatus(order: PurchaseOrder, status: OrderStatus) {
    setUpdating(true)
    const res = await updateOrderStatus(order.id, status)
    setUpdating(false)
    if (res.success) {
      toast.success("Statut mis à jour.")
      setLoading(true)
      refreshOrders()
      setDetail(null)
    } else {
      toast.error(USER_MSG.update)
    }
  }

  const columns: DataTableColumn<PurchaseOrder>[] = [
    {
      key: "order",
      header: "N° commande",
      cell: (row) => (
        <span className="font-mono text-xs">{row.orderNumber}</span>
      ),
    },
    {
      key: "product",
      header: "Produit",
      cell: (row) => row.productName ?? `#${row.productId}`,
    },
    {
      key: "supplier",
      header: "Fournisseur",
      hideBelow: "md",
      cell: (row) => row.supplierName ?? `#${row.supplierId}`,
    },
    {
      key: "qty",
      header: "Quantité",
      cell: (row) => row.quantity,
    },
    {
      key: "cost",
      header: "Coût total",
      cell: (row) =>
        `${row.totalCost.toLocaleString("fr-FR")} ${row.currency}`,
    },
    {
      key: "status",
      header: "Statut",
      cell: (row) => (
        <span
          className={cn(
            "inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1",
            STATUS_BADGE[row.status]
          )}
        >
          {STATUS_LABEL[row.status]}
        </span>
      ),
    },
    {
      key: "date",
      header: "Date",
      hideBelow: "md",
      cell: (row) => formatDate(row.createdAt),
    },
    {
      key: "actions",
      header: "Actions",
      cell: (row) => (
        <div className="flex gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setDetail(row)
            }}
            className="text-xs text-emerald-600 hover:underline"
          >
            Détail
          </button>
          {NEXT_STATUS[row.status] ? (
            <button
              type="button"
              disabled={updating}
              onClick={(e) => {
                e.stopPropagation()
                changeStatus(row, NEXT_STATUS[row.status]!)
              }}
              className="inline-flex items-center gap-0.5 text-xs text-gray-600"
            >
              <ChevronDown className="h-3 w-3" />
              Avancer
            </button>
          ) : null}
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50">
            <ShoppingCart className="h-6 w-6 text-emerald-600" />
          </span>
          <div>
            <h1 className="text-xl font-bold sm:text-2xl">Commandes</h1>
            <p className="text-sm text-gray-500">
              Historique & suivi des achats fournisseurs
            </p>
          </div>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
          <Link
            href="/suppliers"
            className="inline-flex flex-1 items-center justify-center rounded-lg px-3 py-2 text-sm text-gray-600 ring-1 ring-gray-200 hover:bg-gray-50 sm:flex-none dark:ring-gray-700"
          >
            Fournisseurs
          </Link>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 sm:flex-none"
          >
            <Plus className="h-4 w-4" />
            Nouvelle commande
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          {
            label: "Dépensé ce mois",
            value: `${monthTotal.toLocaleString("fr-FR")} XAF`,
          },
          { label: "En cours", value: String(inProgress) },
          { label: "Total commandes", value: String(orders.length) },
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

      <SmartDecisionsHistory />

      {error ? (
        <div className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-600/20">
          {error}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2 border-b border-gray-100 pb-2 dark:border-gray-800">
        <button
          type="button"
          onClick={() => setPageView("orders")}
          className={cn(
            "rounded-lg px-4 py-2 text-sm font-medium",
            pageView === "orders"
              ? "bg-emerald-600 text-white"
              : "text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
          )}
        >
          Commandes
        </button>
        <button
          type="button"
          onClick={() => setPageView("transfers")}
          className={cn(
            "rounded-lg px-4 py-2 text-sm font-medium",
            pageView === "transfers"
              ? "bg-emerald-600 text-white"
              : "text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
          )}
        >
          Transferts
        </button>
      </div>

      {pageView === "transfers" ? (
        <TransfersTab canManage={canManage} />
      ) : (
        <>
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => {
              setLoading(true)
              setTab(t.value)
            }}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium",
              tab === t.value
                ? "bg-emerald-600 text-white"
                : "text-gray-500 hover:bg-gray-100"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <DataTable
        title="Historique des commandes"
        count={filtered.length}
        columns={columns}
        data={filtered}
        loading={loading}
        onRowClick={setDetail}
        getRowKey={(row) => row.id}
        emptyMessage="Aucune commande pour le moment."
      />
        </>
      )}

      <SidePanel
        isOpen={detail !== null}
        onClose={() => setDetail(null)}
        title="Détail commande"
      >
        {detail ? (
          <div className="space-y-3 text-sm">
            <p>
              <strong>{detail.orderNumber}</strong>
            </p>
            <p>Produit : {detail.productName}</p>
            <p>
              Fournisseur :{" "}
              {detail.supplierName ? (
                detail.supplierName
              ) : (
                <Link href="/suppliers" className="text-emerald-600">
                  #{detail.supplierId}
                </Link>
              )}
            </p>
            <p>Entrepôt : {detail.warehouseName}</p>
            <p>
              Quantité : {detail.quantity} —{" "}
              {detail.totalCost.toLocaleString("fr-FR")} {detail.currency}
            </p>
            <p>Statut : {STATUS_LABEL[detail.status]}</p>
            {detail.expectedDelivery ? (
              <p>Livraison prévue : {formatDate(detail.expectedDelivery)}</p>
            ) : null}
            {detail.predicted ? (
              <p className="text-indigo-600">Commande prédite (RADAR)</p>
            ) : null}
            {detail.notes ? <p>Notes : {detail.notes}</p> : null}
          </div>
        ) : null}
      </SidePanel>

      <CreateOrderModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        products={products}
        onCreated={() => {
          setLoading(true)
          refreshOrders()
        }}
      />
    </div>
  )
}
