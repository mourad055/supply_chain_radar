"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import {
  Cloud,
  Cpu,
  Bot,
  Database,
  Sparkles,
  Loader2,
  CheckCircle2,
} from "lucide-react"
import Link from "next/link"
import { useAgent } from "@/lib/hooks/useAgent"
import { predictLocalDays } from "@/lib/ml/local-model"
import { AI_MODULES } from "@/lib/ai-labels"
import { USER_MSG } from "@/lib/user-errors"
import type { ApiResult, PredictResponse, RagQueryResult } from "@/types"
import { cn } from "@/lib/utils"

const DEMO_PRODUCT = {
  productName: "Riz premium",
  currentStock: 120,
  threshold: 50,
  warehouseName: "Douala Central",
  unit: "sacs",
}

export default function AIShowcasePage() {
  const { agentStatus, lastDecisions, triggerAnalysis } = useAgent(10)

  const [cloudOut, setCloudOut] = useState<string | null>(null)
  const [cloudLoading, setCloudLoading] = useState(false)

  const [localOut, setLocalOut] = useState<string | null>(null)
  const [localLoading, setLocalLoading] = useState(false)
  const [localProgress, setLocalProgress] = useState(0)

  const [expertAnswer, setExpertAnswer] = useState<string | null>(null)
  const [expertSources, setExpertSources] = useState<RagQueryResult["sources"]>([])
  const [expertQ, setExpertQ] = useState(
    "Quel est le délai fournisseur idéal au Cameroun ?"
  )
  const [expertLoading, setExpertLoading] = useState(false)

  async function testCloudAnalysis() {
    setCloudLoading(true)
    setCloudOut(null)
    try {
      const res = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(DEMO_PRODUCT),
      })
      const json = (await res.json()) as ApiResult<PredictResponse>
      setCloudOut(
        json.success && json.data
          ? `${json.data.analyse}\n\n→ ${json.data.recommandation}`
          : USER_MSG.predict
      )
    } catch {
      setCloudOut(USER_MSG.predict)
    } finally {
      setCloudLoading(false)
    }
  }

  async function testLocalPrediction() {
    setLocalLoading(true)
    setLocalOut(null)
    setLocalProgress(10)
    const interval = setInterval(() => {
      setLocalProgress((p) => Math.min(95, p + 8))
    }, 200)
    try {
      const { days, inferenceMs } = await predictLocalDays({
        currentStock: 120,
        threshold: 50,
        capacity: 500,
        movements: [
          {
            type: "out",
            quantity: 12,
            created_at: new Date().toISOString(),
          },
        ],
      })
      setLocalOut(
        `Rupture estimée dans ${days} jours (${inferenceMs} ms)\n🔒 Calcul effectué sur votre appareil uniquement.`
      )
    } catch {
      setLocalOut("Calcul local indisponible.")
    } finally {
      clearInterval(interval)
      setLocalProgress(100)
      setLocalLoading(false)
    }
  }

  async function testExpertise() {
    setExpertLoading(true)
    setExpertAnswer(null)
    try {
      const res = await fetch("/api/rag-query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: expertQ }),
      })
      const json = (await res.json()) as ApiResult<RagQueryResult>
      if (json.success && json.data) {
        setExpertAnswer(json.data.answer)
        setExpertSources(json.data.sources)
      } else {
        setExpertAnswer(USER_MSG.expertise)
      }
    } catch {
      setExpertAnswer(USER_MSG.expertise)
    } finally {
      setExpertLoading(false)
    }
  }

  const rows = [
    {
      module: AI_MODULES.cloud.title,
      role: "Analyse & rapports",
      impact: "Prédictions, chat RADAR, rapports exécutifs",
    },
    {
      module: AI_MODULES.local.title,
      role: "Calcul embarqué",
      impact: "Estimation de rupture sans transfert de données",
    },
    {
      module: AI_MODULES.agent.title,
      role: "Pilote automatique",
      impact: "Commandes auto, escalades, alertes managers",
    },
    {
      module: AI_MODULES.expertise.title,
      role: "Base de connaissances",
      impact: "Procédures logistiques sourcées (Cameroun)",
    },
  ]

  return (
    <div className="scr-page pb-12">
      <header>
        <div className="flex flex-wrap items-start gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
            <Sparkles className="h-6 w-6 text-primary" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              Espace gouvernance
            </p>
            <h1 className="mt-1 text-xl font-bold text-foreground sm:text-2xl">
              Modules intelligents
            </h1>
            <p className="text-sm text-muted-foreground">
              Quatre briques d&apos;aide à la décision intégrées à votre chaîne
              logistique
            </p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ShowcaseCard
          badge={AI_MODULES.cloud.badge}
          badgeColor="bg-accent/15 text-accent"
          bg="bg-accent/10 dark:bg-accent/10"
          icon={<Cloud className="h-8 w-8 text-accent" />}
          title={AI_MODULES.cloud.title}
          description={AI_MODULES.cloud.description}
        >
          <p className="mb-2 text-xs text-accent/80 dark:text-accent/80">
            Moteur : Groq — Llama 3.3 70B (API gratuite, ~300 ms)
          </p>
          <button
            type="button"
            onClick={testCloudAnalysis}
            disabled={cloudLoading}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {cloudLoading ? (
              <Loader2 className="inline h-4 w-4 animate-spin" />
            ) : (
              "Tester une analyse produit"
            )}
          </button>
          {cloudOut ? (
            <pre className="mt-3 max-h-32 overflow-auto rounded-lg bg-card/80 p-3 text-xs dark:bg-card">
              {cloudOut}
            </pre>
          ) : null}
        </ShowcaseCard>

        <ShowcaseCard
          badge={AI_MODULES.local.badge}
          badgeColor="bg-primary/10 text-primary"
          bg="bg-primary/5 dark:bg-primary/10"
          icon={<Cpu className="h-8 w-8 text-primary" />}
          title={AI_MODULES.local.title}
          description={AI_MODULES.local.description}
        >
          <p className="text-xs text-muted-foreground">🔒 Données non transmises</p>
          {localLoading ? (
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-primary/20">
              <div
                className="h-full bg-primary transition-all"
                style={{ width: `${localProgress}%` }}
              />
            </div>
          ) : null}
          <button
            type="button"
            onClick={testLocalPrediction}
            disabled={localLoading}
            className="mt-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            Lancer une estimation locale
          </button>
          {localOut ? (
            <pre className="mt-3 rounded-lg bg-card/80 p-3 text-xs dark:bg-card">
              {localOut}
            </pre>
          ) : null}
        </ShowcaseCard>

        <ShowcaseCard
          badge={AI_MODULES.agent.badge}
          badgeColor="bg-primary/10 text-primary"
          bg="bg-primary/10 dark:bg-primary/10"
          icon={<Bot className="h-8 w-8 text-primary" />}
          title={AI_MODULES.agent.title}
          description={AI_MODULES.agent.description}
        >
          <p className="text-sm">
            Statut :{" "}
            <strong>
              {agentStatus === "running"
                ? "Actif"
                : agentStatus === "analyzing"
                  ? "Analyse…"
                  : "En veille"}
            </strong>
          </p>
          <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
            {lastDecisions.slice(0, 3).map((d, i) => (
              <li key={i}>• {d.action}</li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => void triggerAnalysis()}
            className="mt-3 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Lancer une analyse réseau
          </button>
        </ShowcaseCard>

        <ShowcaseCard
          badge={AI_MODULES.expertise.badge}
          badgeColor="bg-warning/15 text-warning"
          bg="bg-warning/10 dark:bg-warning/10"
          icon={<Database className="h-8 w-8 text-warning" />}
          title={AI_MODULES.expertise.title}
          description={AI_MODULES.expertise.description}
        >
          <input
            value={expertQ}
            onChange={(e) => setExpertQ(e.target.value)}
            className="w-full rounded-lg border border-warning/30 px-3 py-2 text-sm dark:border-warning/30 dark:bg-card"
            placeholder="Posez une question logistique…"
          />
          <button
            type="button"
            onClick={testExpertise}
            disabled={expertLoading}
            className="mt-2 rounded-lg bg-warning px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            {expertLoading ? (
              <Loader2 className="inline h-4 w-4 animate-spin" />
            ) : (
              "Consulter l'expertise"
            )}
          </button>
          {expertAnswer ? (
            <div className="mt-3">
              <p className="text-sm">{expertAnswer}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {expertSources.map((s, i) => (
                  <span
                    key={i}
                    className="rounded bg-warning/15 px-2 py-0.5 text-[10px] text-warning"
                  >
                    {s.title}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </ShowcaseCard>
      </div>

      <section className="overflow-hidden rounded-xl bg-card ring-1 ring-border dark:bg-card dark:ring-border">
        <table className="w-full text-sm">
          <thead className="bg-muted dark:bg-muted">
            <tr>
              <th className="px-4 py-3 text-left">Module</th>
              <th className="px-4 py-3 text-left">Rôle</th>
              <th className="px-4 py-3 text-left">Statut</th>
              <th className="px-4 py-3 text-left">Impact opérationnel</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.module}
                className="border-t border-border dark:border-border"
              >
                <td className="px-4 py-3 font-medium">{r.module}</td>
                <td className="px-4 py-3">{r.role}</td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                    <CheckCircle2 className="h-3 w-3" />
                    Actif
                  </span>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{r.impact}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <p className="text-center text-sm text-muted-foreground">
        <Link href="/manage/dashboard" className="text-primary hover:underline">
          Retour au dashboard
        </Link>
      </p>
    </div>
  )
}

function ShowcaseCard({
  badge,
  badgeColor,
  bg,
  icon,
  title,
  description,
  children,
}: {
  badge: string
  badgeColor: string
  bg: string
  icon: React.ReactNode
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("rounded-2xl p-6", bg)}
    >
      <span
        className={cn("rounded-full px-2 py-0.5 text-xs font-medium", badgeColor)}
      >
        {badge}
      </span>
      <div className="mt-4">{icon}</div>
      <h2 className="mt-2 text-lg font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground dark:text-muted-foreground">
        {description}
      </p>
      <div className="mt-4">{children}</div>
    </motion.div>
  )
}
