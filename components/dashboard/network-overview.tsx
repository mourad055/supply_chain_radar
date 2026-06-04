"use client"

import Link from "next/link"
import Image from "next/image"
import { motion } from "framer-motion"
import {
  StatusBadge,
  warehouseStatusVariant,
} from "@/components/shared/status-badge"
import { networkPreviewImage } from "@/lib/images"
import type { Warehouse } from "@/types"

const STATUS_SHORT: Record<Warehouse["status"], string> = {
  nominal: "OK",
  warning: "Attention",
  critical: "Critique",
}

interface NetworkOverviewProps {
  warehouses: Warehouse[]
}

export function NetworkOverview({ warehouses }: NetworkOverviewProps) {
  if (warehouses.length === 0) return null

  return (
    <section className="mb-6 rounded-xl bg-white p-4 ring-1 ring-gray-100 dark:bg-gray-900 dark:ring-gray-800 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-gray-900 dark:text-white sm:text-lg">
          Aperçu du réseau
        </h3>
        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
          {warehouses.length} site{warehouses.length > 1 ? "s" : ""} actif
          {warehouses.length > 1 ? "s" : ""}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {warehouses.map((warehouse, index) => (
          <motion.div
            key={warehouse.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1 }}
            whileHover={{ y: -2 }}
          >
            <Link
              href={`/warehouses/${warehouse.id}`}
              className="group relative block overflow-hidden rounded-xl transition-all hover:ring-2 hover:ring-emerald-500"
            >
              <div className="relative h-24 w-full overflow-hidden">
                <Image
                  src={networkPreviewImage(index)}
                  alt={warehouse.name}
                  fill
                  className="object-cover object-center transition-transform duration-300 group-hover:scale-105"
                  sizes="(max-width: 640px) 50vw, 25vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent dark:from-black/70" />
                <div className="absolute right-2 top-2">
                  <StatusBadge
                    variant={warehouseStatusVariant(warehouse.status)}
                    label={STATUS_SHORT[warehouse.status]}
                    compact
                    onImage
                  />
                </div>
                <p className="absolute bottom-0 left-0 right-0 truncate px-3 py-2 text-xs font-semibold text-white">
                  {warehouse.name}
                </p>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  )
}
