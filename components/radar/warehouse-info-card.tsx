"use client"

import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowRight } from "lucide-react"
import { StatusBadge } from "@/components/shared/status-badge"
import { useTheme } from "@/lib/hooks/useTheme"
import type { WarehouseGeo } from "@/lib/radar/warehouses-geo"
import { cn } from "@/lib/utils"

interface WarehouseInfoCardProps {
  warehouse: WarehouseGeo | null
}

export function WarehouseInfoCard({ warehouse }: WarehouseInfoCardProps) {
  const { isDark } = useTheme()

  return (
    <AnimatePresence mode="wait">
      {warehouse ? (
        <motion.div
          key={warehouse.id}
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className={cn(
            "w-full rounded-2xl border px-4 py-3 backdrop-blur-md sm:px-6 sm:py-4",
            isDark
              ? "border-cyan-800/50 bg-[#0A1628]/90 text-white shadow-[0_0_30px_rgba(14,165,233,0.15)]"
              : "border-gray-200 bg-white/95 text-gray-900 shadow-xl"
          )}
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold">{warehouse.name}</h3>
            <StatusBadge variant={warehouse.status} />
          </div>

          <div className="grid grid-cols-3 gap-2 text-center sm:gap-4">
            <div>
              <p
                className={cn(
                  "text-xs",
                  isDark ? "text-gray-400" : "text-gray-500"
                )}
              >
                Remplissage
              </p>
              <p className="text-base font-semibold sm:text-lg">
                {warehouse.fillRate}%
              </p>
            </div>
            <div>
              <p
                className={cn(
                  "text-xs",
                  isDark ? "text-gray-400" : "text-gray-500"
                )}
              >
                Stock
              </p>
              <p className="text-base font-semibold sm:text-lg">
                {warehouse.currentStock.toLocaleString("fr-FR")}
              </p>
            </div>
            <div>
              <p
                className={cn(
                  "text-xs",
                  isDark ? "text-gray-400" : "text-gray-500"
                )}
              >
                Alertes
              </p>
              <p className="text-base font-semibold sm:text-lg">
                {warehouse.criticalAlerts}
              </p>
            </div>
          </div>

          <div className="mt-4">
            <div
              className={cn(
                "h-2 overflow-hidden rounded-full",
                isDark ? "bg-gray-800" : "bg-gray-100"
              )}
            >
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${warehouse.fillRate}%` }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="h-full rounded-full"
                style={{ backgroundColor: warehouse.color }}
              />
            </div>
          </div>

          <Link
            href={`/warehouses/${warehouse.id}`}
            className="mt-4 inline-flex items-center gap-1 rounded-lg bg-cyan-600 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-cyan-500"
          >
            Voir détail
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
