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
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <ShoppingCart className="h-4 w-4" />
        </span>
      )
    case "auto_transfer":
      return (
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-success/15 text-success">
          <ArrowLeftRight className="h-4 w-4" />
        </span>
      )
    case "escalate_alert":
      return (
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-danger/15 text-danger">
          <AlertTriangle className="h-4 w-4" />
        </span>
      )
    case "notify_manager":
      return (
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-warning/15 text-warning">
          <Bell className="h-4 w-4" />
        </span>
      )
    default:
      return (
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/15 text-accent">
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
      className="scr-panel mb-6 p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Bot className="h-5 w-5 text-accent" />
          <h3 className="text-base font-semibold text-foreground">
            {AI_MODULES.agent.title}
          </h3>
          <span className="rounded bg-accent/15 px-1.5 py-0.5 text-[10px] font-medium text-accent">
            {AI_MODULES.agent.badge}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {agentStatus === "running" ? (
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-75" />
                <span className="relative size-2 rounded-full bg-success" />
              </span>
            ) : agentStatus === "analyzing" ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <span className="size-2 rounded-full bg-muted-foreground/40" />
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
            className="scr-btn scr-btn--primary px-3 py-1.5 text-xs disabled:opacity-50"
          >
            Analyser maintenant
          </button>
        </div>
      </div>

      <div className="mt-4 divide-y divide-border">
        {lastDecisions.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">
            Aucune décision récente. Lancez une analyse.
          </p>
        ) : (
          lastDecisions.slice(0, 5).map((d, i) => (
            <div key={i} className="flex items-start gap-3 py-3">
              <DecisionIcon type={d.type} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-foreground">{d.action}</p>
                <p className="line-clamp-1 text-xs text-muted-foreground">
                  {d.reasoning}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Confiance {d.confidence}%
                </p>
              </div>
              <span
                className={cn(
                  "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium",
                  d.executed
                    ? "bg-success/15 text-success"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {d.executed ? "Exécuté" : "Suggéré"}
              </span>
            </div>
          ))
        )}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-1.5 border-t border-border pt-4 sm:gap-3">
        <div className="min-w-0 text-center">
          <p className="text-base font-bold text-foreground sm:text-lg">
            {todayCount}
          </p>
          <p className="text-[9px] leading-tight text-muted-foreground sm:text-[10px]">
            Décisions récentes
          </p>
        </div>
        <div className="min-w-0 text-center">
          <p className="text-base font-bold text-foreground sm:text-lg">
            {autoOrders}
          </p>
          <p className="text-[9px] leading-tight text-muted-foreground sm:text-[10px]">
            Commandes auto
          </p>
        </div>
        <div className="min-w-0 text-center">
          <p className="text-base font-bold text-foreground sm:text-lg">
            {escalations}
          </p>
          <p className="text-[9px] leading-tight text-muted-foreground sm:text-[10px]">
            Escalades
          </p>
        </div>
      </div>
      {lastAnalysis ? (
        <p className="mt-2 text-center text-[10px] text-muted-foreground">
          Dernière analyse : {lastAnalysis.toLocaleString("fr-FR")}
        </p>
      ) : null}
    </motion.section>
  )
}
