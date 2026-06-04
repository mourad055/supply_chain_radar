"use client"

import Link from "next/link"
import Image from "next/image"
import { motion } from "framer-motion"
import { Activity, TrendingUp } from "lucide-react"

interface HeroBannerProps {
  /** Taux de disponibilité affiché sur le badge (ex. KPI fill rate) */
  availabilityRate?: number
}

export function HeroBanner({ availabilityRate = 98.5 }: HeroBannerProps) {
  const rateLabel =
    typeof availabilityRate === "number"
      ? `${availabilityRate}%`
      : "98.5%"

  return (
    <section className="grid grid-cols-1 overflow-hidden rounded-xl md:grid-cols-2">
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col justify-center bg-gradient-to-br from-emerald-700 to-emerald-500 px-6 py-8 sm:px-8"
      >
        <span className="mb-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-800/50 px-3 py-1 text-xs font-medium text-emerald-100">
          <Activity className="h-3 w-3" />
          Supervision en temps réel
        </span>
        <h2 className="text-xl font-bold leading-tight text-white sm:text-2xl">
          Gérez votre réseau logistique
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-emerald-100">
          Centralisez vos entrepôts, anticipez les ruptures et optimisez vos
          flux avec l&apos;IA.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/warehouses"
            className="rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-emerald-700 shadow-sm transition-colors duration-150 hover:bg-emerald-50"
          >
            Ajouter un mouvement
          </Link>
          <Link
            href="/alerts"
            className="rounded-lg border border-emerald-400/50 bg-emerald-600/50 px-5 py-2.5 text-sm text-white transition-colors duration-150 hover:bg-emerald-600/70"
          >
            Voir les alertes
          </Link>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 1.05 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.1 }}
        className="relative hidden h-48 overflow-hidden md:block md:h-auto md:min-h-[220px]"
      >
        <Image
          src="/images/warehouse-1.jpg"
          alt="Entrepôt logistique"
          fill
          className="object-cover object-center"
          priority
          sizes="(max-width: 768px) 100vw, 50vw"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-600/40 to-transparent dark:from-emerald-900/50" />
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4 }}
          className="absolute bottom-4 right-4 flex items-center gap-3 rounded-xl bg-white/95 px-4 py-3 shadow-lg backdrop-blur-sm dark:bg-gray-900/95"
        >
          <span className="rounded-lg bg-emerald-50 p-1.5 text-emerald-600 dark:bg-emerald-950">
            <TrendingUp className="h-8 w-8" />
          </span>
          <div>
            <p className="text-lg font-bold text-gray-900 dark:text-white">
              {rateLabel}
            </p>
            <p className="text-xs text-gray-500">Taux de disponibilité</p>
          </div>
        </motion.div>
      </motion.div>
    </section>
  )
}
