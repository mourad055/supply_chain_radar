"use client"

import Link from "next/link"
import Image from "next/image"
import { motion } from "framer-motion"
import { AlertTriangle, ArrowRight } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import type { Alert } from "@/types"

interface AlertsPreviewProps {
  alerts: Alert[]
}

const URGENCY_LABEL: Record<Alert["urgency"], string> = {
  critique: "Critique",
  moyenne: "Moyenne",
  faible: "Faible",
}

export function AlertsPreview({ alerts }: AlertsPreviewProps) {
  const latest = alerts.slice(0, 3)

  if (latest.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <Image
          src="/images/supply-chain.jpg"
          alt="Chaîne logistique"
          width={200}
          height={120}
          className="mb-4 rounded-xl object-cover opacity-40"
        />
        <p className="text-sm font-medium text-muted-foreground">Aucune alerte active</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Votre réseau logistique fonctionne parfaitement
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {latest.map((alert, index) => (
        <motion.div
          key={alert.id}
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, delay: index * 0.1 }}
          className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 p-3"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-warning/15">
            <AlertTriangle className="h-4 w-4 text-warning" />
          </span>
          <p className="flex-1 truncate text-sm text-foreground/90">
            {alert.message}
          </p>
          <Badge variant={alert.urgency}>{URGENCY_LABEL[alert.urgency]}</Badge>
        </motion.div>
      ))}

      <Link
        href="/alerts"
        className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
      >
        Voir toutes les alertes
        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  )
}
