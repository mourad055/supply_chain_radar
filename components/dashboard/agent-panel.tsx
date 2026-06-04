"use client"

import { motion } from "framer-motion"
import {
  Bot,
  ShoppingCart,
  AlertTriangle,
  Bell,
  ArrowLeftRight,
  Loader2,
} from "lucide-react"
import { useAgent } from "@/lib/hooks/useAgent"
import type { AgentDecision } from "@/lib/agent/supply-chain-agent"
import { AI_MODULES } from "@/lib/ai-labels"
import { cn } from "@/lib/utils"

function DecisionIcon({ type }: { type: AgentDecision["type"] }) {
  switch (type) {
    case "auto_order":
      return (
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
          <ShoppingCart className="h-4 w-4" />
        </span>
      )
    case "auto_transfer":
      return (
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-100 text-cyan-600">
          <ArrowLeftRight className="h-4 w-4" />
        </span>
      )
    case "escalate_alert":
      return (
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-100 text-red-600">
          <AlertTriangle className="h-4 w-4" />
        </span>
      )
    case "notify_manager":
      return (
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
          <Bell className="h-4 w-4" />
        </span>
      )
    default:
      return (
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
          <ArrowLeftRight className="h-4 w-4" />
        </span>
      )
  }
}

export function AgentPanel() {
  const { agentStatus, lastDecisions, lastAnalysis, triggerAnalysis } =
    useAgent(5)

  const todayCount = lastDecisions.length
  const autoOrders = lastDecisions.filter(
    (d) => d.type === "auto_order" && d.executed
  ).length
  const escalations = lastDecisions.filter(
    (d) => d.type === "escalate_alert"
  ).length

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-6 rounded-xl bg-white p-4 ring-1 ring-gray-100 dark:bg-gray-900 dark:ring-gray-800 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Bot className="h-5 w-5 text-purple-600" />
          <h3 className="text-base font-semibold text-gray-900 dark:text-white">
            {AI_MODULES.agent.title}
          </h3>
          <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-medium text-purple-700">
            {AI_MODULES.agent.badge}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-xs text-gray-500">
            {agentStatus === "running" ? (
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-green-400 opacity-75" />
                <span className="relative size-2 rounded-full bg-green-500" />
              </span>
            ) : agentStatus === "analyzing" ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <span className="size-2 rounded-full bg-gray-300" />
            )}
            {agentStatus === "running"
              ? "Actif"
              : agentStatus === "analyzing"
                ? "Analyse…"
                : "En veille"}
          </span>
          <button
            type="button"
            onClick={() => void triggerAnalysis()}
            disabled={agentStatus === "analyzing"}
            className="rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-purple-700 disabled:opacity-50"
          >
            Analyser maintenant
          </button>
        </div>
      </div>

      <div className="mt-4 divide-y divide-gray-50 dark:divide-gray-800">
        {lastDecisions.length === 0 ? (
          <p className="py-4 text-sm text-gray-400">
            Aucune décision récente. Lancez une analyse.
          </p>
        ) : (
          lastDecisions.slice(0, 5).map((d, i) => (
            <div key={i} className="flex items-start gap-3 py-3">
              <DecisionIcon type={d.type} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {d.action}
                </p>
                <p className="line-clamp-1 text-xs text-gray-500">
                  {d.reasoning}
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  Confiance {d.confidence}%
                </p>
              </div>
              <span
                className={cn(
                  "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium",
                  d.executed
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-gray-50 text-gray-500"
                )}
              >
                {d.executed ? "Exécuté" : "Suggéré"}
              </span>
            </div>
          ))
        )}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-1.5 border-t border-gray-100 pt-4 sm:gap-3 dark:border-gray-800">
        <div className="min-w-0 text-center">
          <p className="text-base font-bold text-gray-900 sm:text-lg dark:text-white">
            {todayCount}
          </p>
          <p className="text-[9px] leading-tight text-gray-500 sm:text-[10px]">
            Décisions récentes
          </p>
        </div>
        <div className="min-w-0 text-center">
          <p className="text-base font-bold text-gray-900 sm:text-lg dark:text-white">
            {autoOrders}
          </p>
          <p className="text-[9px] leading-tight text-gray-500 sm:text-[10px]">
            Commandes auto
          </p>
        </div>
        <div className="min-w-0 text-center">
          <p className="text-base font-bold text-gray-900 sm:text-lg dark:text-white">
            {escalations}
          </p>
          <p className="text-[9px] leading-tight text-gray-500 sm:text-[10px]">
            Escalades
          </p>
        </div>
      </div>
      {lastAnalysis ? (
        <p className="mt-2 text-center text-[10px] text-gray-400">
          Dernière analyse : {lastAnalysis.toLocaleString("fr-FR")}
        </p>
      ) : null}
    </motion.section>
  )
}
