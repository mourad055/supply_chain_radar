"use client"

import { useCallback, useEffect, useState } from "react"
import {
  getSupplyChainAgent,
  type AgentDecision,
} from "@/lib/agent/supply-chain-agent"

export function useAgent(intervalMinutes = 5) {
  const [agentStatus, setAgentStatus] = useState<
    "running" | "idle" | "analyzing"
  >("idle")
  const [lastDecisions, setLastDecisions] = useState<AgentDecision[]>([])
  const [lastAnalysis, setLastAnalysis] = useState<Date | null>(null)

  const refreshDecisions = useCallback(async () => {
    const agent = getSupplyChainAgent()
    const list = await agent.getLastDecisions(10)
    setLastDecisions(list)
    setAgentStatus(agent.getStatus())
    setLastAnalysis(agent.getLastAnalysis())
  }, [])

  const triggerAnalysis = useCallback(async () => {
    const agent = getSupplyChainAgent()
    setAgentStatus("analyzing")
    await agent.analyze()
    await refreshDecisions()
  }, [refreshDecisions])

  useEffect(() => {
    const agent = getSupplyChainAgent()
    agent.start(intervalMinutes)

    let cancelled = false
    const poll = () => {
      if (cancelled) return
      void refreshDecisions()
    }
    poll()
    const pollId = setInterval(poll, 30_000)

    return () => {
      cancelled = true
      clearInterval(pollId)
      agent.stop()
    }
  }, [intervalMinutes, refreshDecisions])

  return {
    agentStatus,
    lastDecisions,
    lastAnalysis,
    triggerAnalysis,
    refreshDecisions,
  }
}
