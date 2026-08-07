"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import {
  FileText,
  Loader2,
  TrendingUp,
  TrendingDown,
  Minus,
} from "lucide-react"
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogContent,
} from "@/components/ui/dialog"
import { useWarehouses, useAlerts, useKPIs } from "@/lib/hooks/useSupabase"
import { USER_MSG, logError } from "@/lib/user-errors"
import type { GlobalReportResponse, ApiResult } from "@/types"

const STATUS_STYLES: Record<GlobalReportResponse["statut"], string> = {
  optimal: "border-success/30 bg-success/15 text-success",
  satisfaisant: "border-accent/30 bg-accent/15 text-accent",
  préoccupant: "border-warning/30 bg-warning/15 text-warning",
  critique: "border-danger/30 bg-danger/15 text-danger",
}

const TREND_CONFIG: Record<
  GlobalReportResponse["tendance"],
  { icon: typeof TrendingUp; color: string; label: string }
> = {
  hausse: { icon: TrendingUp, color: "text-success", label: "En hausse" },
  stable: { icon: Minus, color: "text-muted-foreground", label: "Stable" },
  baisse: { icon: TrendingDown, color: "text-danger", label: "En baisse" },
}

// Couleur de la jauge selon le score (lisible sur les deux thèmes).
// Couleurs hex alignées sur les tokens (SVG / stroke n’accepte pas var(--…)).
function scoreColor(score: number): string {
  if (score >= 75) return "#067647" // success
  if (score >= 50) return "#6d28d9" // primary
  if (score >= 25) return "#b54708" // warning
  return "#b42318" // danger
}

function ScoreGauge({ score }: { score: number }) {
  const radius = 52
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (score / 100) * circumference
  const color = scoreColor(score)

  return (
    <div className="relative h-32 w-32">
      <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120">
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          className="text-border"
          stroke="currentColor"
          strokeWidth="10"
        />
        <motion.circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold text-foreground">{score}</span>
        <span className="text-xs text-muted-foreground">/ 100</span>
      </div>
    </div>
  )
}

export function GlobalReportButton() {
  const { data: warehouses } = useWarehouses()
  const { data: alerts } = useAlerts()
  const { data: kpis } = useKPIs()

  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<GlobalReportResponse | null>(null)

  async function handleGenerate() {
    if (!kpis) return
    setOpen(true)
    setLoading(true)
    setError(null)
    setReport(null)
    try {
      const response = await fetch("/api/global-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ warehouses, alerts, kpis }),
      })
      const json = (await response.json()) as ApiResult<GlobalReportResponse>
      if (!response.ok || !json.success || !json.data) {
        throw new Error(USER_MSG.report)
      }
      setReport(json.data)
    } catch (err) {
      logError("global-report", err)
      setError(USER_MSG.report)
    } finally {
      setLoading(false)
    }
  }

  const trend = report ? TREND_CONFIG[report.tendance] : null
  const TrendIcon = trend?.icon

  return (
    <>
      <button
        type="button"
        onClick={handleGenerate}
        disabled={loading || !kpis}
        className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-colors duration-150 hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <FileText className="h-4 w-4" />
        )}
        {loading ? "Génération..." : "Générer rapport IA"}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogHeader>
          <DialogTitle>Rapport exécutif global</DialogTitle>
        </DialogHeader>
        <DialogContent>
          {loading ? (
            <div className="flex flex-col items-center gap-3 py-10 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm">Génération du rapport en cours...</p>
            </div>
          ) : error ? (
            <div className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
              {error}
            </div>
          ) : report ? (
            <div className="flex flex-col gap-5">
              <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
                <ScoreGauge score={report.scoreGlobal} />
                <div className="flex flex-col items-center gap-2 sm:items-end">
                  <span
                    className={`inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium capitalize ${STATUS_STYLES[report.statut]}`}
                  >
                    {report.statut}
                  </span>
                  {trend && TrendIcon ? (
                    <span className="inline-flex items-center gap-1.5 text-sm text-foreground/80">
                      <TrendIcon className={`h-4 w-4 ${trend.color}`} />
                      {trend.label}
                    </span>
                  ) : null}
                </div>
              </div>

              <p className="text-sm leading-relaxed text-foreground/90">
                {report.resume}
              </p>

              {report.priorites.length > 0 ? (
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-foreground">
                    Actions prioritaires
                  </h3>
                  <ul className="flex flex-col gap-2">
                    {report.priorites.map((priorite, index) => (
                      <motion.li
                        key={index}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.08 }}
                        className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 p-3 text-sm text-foreground/90"
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
                          {index + 1}
                        </span>
                        {priorite}
                      </motion.li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  )
}
