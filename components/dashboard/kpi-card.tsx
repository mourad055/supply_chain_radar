"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import type { LucideIcon } from "lucide-react"
import { TrendingDown, TrendingUp } from "lucide-react"
import { cn } from "@/lib/utils"
import { AnimatedNumber } from "@/components/shared/animated-number"

export interface KpiCardProps {
  title: string
  value: string | number
  suffix?: string
  icon: LucideIcon
  iconColor: string
  iconBg: string
  trend?: number
  trendLabel?: string
  loading?: boolean
  index?: number
  /** Padding et typo réduits sur mobile */
  compact?: boolean
  /** Lien vers l’écran d’action (KPI actionnable) */
  href?: string
}

export function KpiCard({
  title,
  value,
  suffix,
  icon: Icon,
  iconColor,
  iconBg,
  trend,
  trendLabel = "vs hier",
  loading = false,
  index = 0,
  compact = false,
  href,
}: KpiCardProps) {
  if (loading) {
    return (
      <div className="animate-pulse cursor-default rounded-xl bg-card p-6 ring-1 ring-border">
        <div className="flex items-start justify-between">
          <div className="h-3 w-24 rounded bg-muted" />
          <div className="size-9 rounded-lg bg-muted" />
        </div>
        <div className="mt-3 h-10 w-16 rounded bg-muted" />
        <div className="mt-2 h-3 w-20 rounded bg-muted/70" />
      </div>
    )
  }

  const isNumber = typeof value === "number"
  const trendPositive = trend !== undefined && trend >= 0

  const body = (
    <>
      <div className="flex items-start justify-between">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {title}
        </p>
        <span
          className={cn(
            "flex items-center justify-center rounded-lg",
            compact ? "size-8 lg:size-9" : "size-9",
            iconBg
          )}
        >
          <Icon
            className={cn(
              compact ? "h-4 w-4 lg:h-5 lg:w-5" : "h-5 w-5",
              iconColor
            )}
          />
        </span>
      </div>

      <p
        className={cn(
          "mt-3 font-bold tracking-tight text-foreground",
          compact ? "text-2xl lg:text-4xl" : "text-4xl"
        )}
      >
        {isNumber ? <AnimatedNumber value={value as number} /> : value}
        {suffix ? (
          <span className="ml-1 text-xl text-muted-foreground">{suffix}</span>
        ) : null}
      </p>

      {trend !== undefined ? (
        <div className="mt-2 flex items-center gap-1">
          {trendPositive ? (
            <TrendingUp className="h-4 w-4 text-success" />
          ) : (
            <TrendingDown className="h-4 w-4 text-danger" />
          )}
          <span
            className={cn(
              "text-xs font-medium",
              trendPositive ? "text-success" : "text-danger"
            )}
          >
            {trendPositive ? "+" : ""}
            {trend}%
          </span>
          <span className="text-xs text-muted-foreground">{trendLabel}</span>
        </div>
      ) : null}
    </>
  )

  const shellClass = cn(
    "rounded-xl bg-card ring-1 ring-border transition-all duration-200",
    compact ? "p-4 lg:p-6" : "p-6",
    href
      ? "block cursor-pointer hover:shadow-md hover:ring-primary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      : "cursor-default hover:shadow-md hover:ring-border"
  )

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.08 }}
      whileHover={{ y: -2 }}
    >
      {href ? (
        <Link href={href} className={shellClass} aria-label={`Voir ${title}`}>
          {body}
        </Link>
      ) : (
        <div className={shellClass}>{body}</div>
      )}
    </motion.div>
  )
}
