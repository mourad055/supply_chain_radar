"use client"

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
}: KpiCardProps) {
  if (loading) {
    return (
      <div className="animate-pulse cursor-default rounded-xl bg-white p-6 ring-1 ring-gray-100 dark:bg-gray-900 dark:ring-gray-800">
        <div className="flex items-start justify-between">
          <div className="h-3 w-24 rounded bg-gray-200 dark:bg-gray-700" />
          <div className="size-9 rounded-lg bg-gray-200 dark:bg-gray-700" />
        </div>
        <div className="mt-3 h-10 w-16 rounded bg-gray-200 dark:bg-gray-700" />
        <div className="mt-2 h-3 w-20 rounded bg-gray-100 dark:bg-gray-800" />
      </div>
    )
  }

  const isNumber = typeof value === "number"
  const trendPositive = trend !== undefined && trend >= 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.08 }}
      whileHover={{ y: -2 }}
      className={cn(
        "cursor-default rounded-xl bg-white ring-1 ring-gray-100 transition-all duration-200 hover:shadow-md hover:ring-gray-200 dark:bg-gray-900 dark:ring-gray-800 dark:hover:ring-gray-700",
        compact ? "p-4 lg:p-6" : "p-6"
      )}
    >
      <div className="flex items-start justify-between">
        <p className="text-xs font-medium uppercase tracking-wider text-gray-500">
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
          "mt-3 font-bold tracking-tight text-gray-900 dark:text-white",
          compact ? "text-2xl lg:text-4xl" : "text-4xl"
        )}
      >
        {isNumber ? <AnimatedNumber value={value as number} /> : value}
        {suffix ? (
          <span className="ml-1 text-xl text-gray-400">{suffix}</span>
        ) : null}
      </p>

      {trend !== undefined ? (
        <div className="mt-2 flex items-center gap-1">
          {trendPositive ? (
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          ) : (
            <TrendingDown className="h-4 w-4 text-red-500" />
          )}
          <span
            className={cn(
              "text-xs font-medium",
              trendPositive ? "text-emerald-600" : "text-red-500"
            )}
          >
            {trendPositive ? "+" : ""}
            {trend}%
          </span>
          <span className="text-xs text-gray-400">{trendLabel}</span>
        </div>
      ) : null}
    </motion.div>
  )
}
