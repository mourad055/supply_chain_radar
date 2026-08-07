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
    <section className="grid grid-cols-1 overflow-hidden rounded-xl border border-border md:grid-cols-2">
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5 }}
        className="relative flex flex-col justify-center bg-foreground px-6 py-8 text-background sm:px-8"
      >
        <div className="pointer-events-none absolute right-0 top-0 h-32 w-32 rounded-full bg-primary/35 blur-3xl" />
        <span className="mb-4 inline-flex w-fit items-center gap-1.5 rounded-md bg-primary/20 px-3 py-1 text-xs font-medium text-primary-foreground ring-1 ring-primary/40">
          <Activity className="h-3 w-3" />
          Pilotage en temps réel
        </span>
        <h2 className="text-xl font-bold leading-tight sm:text-2xl">
          Gérez votre réseau logistique
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-400">
          Centralisez vos entrepôts, anticipez les ruptures et optimisez vos
          flux avec l&apos;IA.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/manage/warehouses"
            className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Voir les entrepôts
          </Link>
          <Link
            href="/manage/alerts"
            className="rounded-lg border border-zinc-600 bg-transparent px-5 py-2.5 text-sm text-background transition-colors hover:bg-zinc-800"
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
        <div className="absolute inset-0 bg-gradient-to-r from-foreground/50 to-transparent" />
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4 }}
          className="absolute bottom-4 right-4 flex items-center gap-3 rounded-xl border border-border bg-card/95 px-4 py-3 shadow-[var(--shadow-card)] backdrop-blur-sm"
        >
          <span className="rounded-lg bg-primary/10 p-1.5 text-primary">
            <TrendingUp className="h-8 w-8" />
          </span>
          <div>
            <p className="text-lg font-bold text-foreground">{rateLabel}</p>
            <p className="text-xs text-muted-foreground">Taux de disponibilité</p>
          </div>
        </motion.div>
      </motion.div>
    </section>
  )
}
