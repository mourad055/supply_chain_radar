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
    <div className="space-y-8 pb-12">
      <header>
        <div className="flex flex-wrap items-start gap-3">
          <Sparkles className="h-8 w-8 shrink-0 text-purple-600" />
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold sm:text-2xl dark:text-white">
              Modules intelligents — Supply Chain Radar
            </h1>
            <p className="text-sm text-gray-500">
              Quatre briques d&apos;aide à la décision intégrées à votre chaîne
              logistique
            </p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ShowcaseCard
          badge={AI_MODULES.cloud.badge}
          badgeColor="bg-blue-100 text-blue-800"
          bg="bg-blue-50 dark:bg-blue-950/20"
          icon={<Cloud className="h-8 w-8 text-blue-600" />}
          title={AI_MODULES.cloud.title}
          description={AI_MODULES.cloud.description}
        >
          <p className="mb-2 text-xs text-blue-700/80 dark:text-blue-300/80">
            Moteur : Groq — Llama 3.3 70B (API gratuite, ~300 ms)
          </p>
          <button
            type="button"
            onClick={testCloudAnalysis}
            disabled={cloudLoading}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {cloudLoading ? (
              <Loader2 className="inline h-4 w-4 animate-spin" />
            ) : (
              "Tester une analyse produit"
            )}
          </button>
          {cloudOut ? (
            <pre className="mt-3 max-h-32 overflow-auto rounded-lg bg-white/80 p-3 text-xs dark:bg-gray-900">
              {cloudOut}
            </pre>
          ) : null}
        </ShowcaseCard>

        <ShowcaseCard
          badge={AI_MODULES.local.badge}
          badgeColor="bg-purple-100 text-purple-800"
          bg="bg-purple-50 dark:bg-purple-950/20"
          icon={<Cpu className="h-8 w-8 text-purple-600" />}
          title={AI_MODULES.local.title}
          description={AI_MODULES.local.description}
        >
          <p className="text-xs text-gray-500">🔒 Données non transmises</p>
          {localLoading ? (
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-purple-200">
              <div
                className="h-full bg-purple-600 transition-all"
                style={{ width: `${localProgress}%` }}
              />
            </div>
          ) : null}
          <button
            type="button"
            onClick={testLocalPrediction}
            disabled={localLoading}
            className="mt-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 disabled:opacity-50"
          >
            Lancer une estimation locale
          </button>
          {localOut ? (
            <pre className="mt-3 rounded-lg bg-white/80 p-3 text-xs dark:bg-gray-900">
              {localOut}
            </pre>
          ) : null}
        </ShowcaseCard>

        <ShowcaseCard
          badge={AI_MODULES.agent.badge}
          badgeColor="bg-emerald-100 text-emerald-800"
          bg="bg-emerald-50 dark:bg-emerald-950/20"
          icon={<Bot className="h-8 w-8 text-emerald-600" />}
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
          <ul className="mt-2 space-y-1 text-xs text-gray-600">
            {lastDecisions.slice(0, 3).map((d, i) => (
              <li key={i}>• {d.action}</li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => void triggerAnalysis()}
            className="mt-3 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white"
          >
            Lancer une analyse réseau
          </button>
        </ShowcaseCard>

        <ShowcaseCard
          badge={AI_MODULES.expertise.badge}
          badgeColor="bg-amber-100 text-amber-800"
          bg="bg-amber-50 dark:bg-amber-950/20"
          icon={<Database className="h-8 w-8 text-amber-600" />}
          title={AI_MODULES.expertise.title}
          description={AI_MODULES.expertise.description}
        >
          <input
            value={expertQ}
            onChange={(e) => setExpertQ(e.target.value)}
            className="w-full rounded-lg border border-amber-200 px-3 py-2 text-sm dark:border-amber-900 dark:bg-gray-900"
            placeholder="Posez une question logistique…"
          />
          <button
            type="button"
            onClick={testExpertise}
            disabled={expertLoading}
            className="mt-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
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
                    className="rounded bg-amber-100 px-2 py-0.5 text-[10px] text-amber-800"
                  >
                    {s.title}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </ShowcaseCard>
      </div>

      <section className="overflow-hidden rounded-xl bg-white ring-1 ring-gray-100 dark:bg-gray-900 dark:ring-gray-800">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 dark:bg-gray-800">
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
                className="border-t border-gray-100 dark:border-gray-800"
              >
                <td className="px-4 py-3 font-medium">{r.module}</td>
                <td className="px-4 py-3">{r.role}</td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" />
                    Actif
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-500">{r.impact}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <p className="text-center text-sm text-gray-500">
        <Link href="/dashboard" className="text-emerald-600 hover:underline">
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
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
        {description}
      </p>
      <div className="mt-4">{children}</div>
    </motion.div>
  )
}
