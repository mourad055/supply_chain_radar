"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import { MessageCircle, Send, X } from "lucide-react"
import type { ApiResult, ChatMessage, ChatResponse, RagQueryResult } from "@/types"
import { USER_MSG } from "@/lib/user-errors"
import { stripActionTags, parseChatActions } from "@/lib/chat/parse-actions"
import { CHAT_MODES } from "@/lib/ai-labels"
import { cn } from "@/lib/utils"

type ChatMode = "assistant" | "expertise"

interface DisplayMessage extends ChatMessage {
  sources?: RagQueryResult["sources"]
  isRag?: boolean
}

const WELCOME: DisplayMessage = {
  role: "assistant",
  content:
    "👋 Bonjour ! Je suis RADAR. Assistant : état de votre réseau en direct. Expertise : procédures et bonnes pratiques logistiques.",
  timestamp: new Date().toISOString(),
}

const SUGGESTIONS_ASSISTANT = [
  "📊 État des stocks",
  "⚠️ Alertes critiques",
  "🔮 Prédictions",
  "📦 Commander du riz 100",
  "📄 Rapport exécutif",
]

const SUGGESTIONS_EXPERTISE = [
  "📋 EOQ et quantité optimale",
  "⚠️ Niveaux d alerte standard",
  "🚚 Délais fournisseurs Cameroun",
  "📊 Taux remplissage optimal",
]

const MAX_MESSAGES = 50

export function Chatbot() {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<ChatMode>("assistant")
  const [messages, setMessages] = useState<DisplayMessage[]>([WELCOME])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, loading])

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim()
      if (!trimmed || loading) return

      const userMsg: DisplayMessage = {
        role: "user",
        content: trimmed,
        timestamp: new Date().toISOString(),
      }

      setMessages((prev) => [...prev, userMsg].slice(-MAX_MESSAGES))
      setInput("")
      setLoading(true)

      try {
        if (mode === "expertise") {
          const res = await fetch("/api/rag-query", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ question: trimmed }),
          })
          const json = (await res.json()) as ApiResult<RagQueryResult>
          const reply: DisplayMessage = {
            role: "assistant",
            content:
              json.success && json.data
                ? json.data.answer
                : USER_MSG.expertise,
            timestamp: new Date().toISOString(),
            sources: json.data?.sources,
            isRag: true,
          }
          setMessages((prev) => [...prev, reply].slice(-MAX_MESSAGES))
        } else {
          const history = [...messages, userMsg].filter(
            (m) => m !== WELCOME || m.role === "user"
          )
          const res = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              message: trimmed,
              conversationHistory: history.slice(-10),
            }),
          })
          const json = (await res.json()) as ApiResult<ChatResponse>
          const raw =
            json.success && json.data
              ? json.data.response
              : USER_MSG.chat
          const reply: DisplayMessage = {
            role: "assistant",
            content: raw,
            timestamp: new Date().toISOString(),
          }
          setMessages((prev) => [...prev, reply].slice(-MAX_MESSAGES))
        }
      } catch {
        const errMsg: DisplayMessage = {
          role: "assistant",
          content: "Connexion impossible.",
          timestamp: new Date().toISOString(),
        }
        setMessages((prev) => [...prev, errMsg].slice(-MAX_MESSAGES))
      } finally {
        setLoading(false)
      }
    },
    [loading, messages, mode]
  )

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      sendMessage(input)
    }
  }

  const showSuggestions = messages.length <= 1
  const suggestions =
    mode === "expertise" ? SUGGESTIONS_EXPERTISE : SUGGESTIONS_ASSISTANT

  return (
    <>
      <motion.button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="fixed z-40 flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl sm:size-14 bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] right-[calc(1rem+env(safe-area-inset-right,0px))]"
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        aria-label="Ouvrir RADAR"
      >
        <MessageCircle className="size-6" />
      </motion.button>

      <AnimatePresence>
        {open ? (
          <motion.div
            className="fixed z-50 flex flex-col overflow-hidden rounded-2xl bg-card shadow-2xl ring-1 ring-border dark:bg-card dark:ring-border inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))] h-[min(500px,calc(100dvh-7rem))] max-h-[min(500px,calc(100dvh-7rem))] sm:inset-x-auto sm:right-[calc(1.5rem+env(safe-area-inset-right,0px))] sm:w-[min(24rem,calc(100vw-2rem))] sm:max-w-96"
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            style={{ transformOrigin: "bottom right" }}
          >
            <header className="bg-primary px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="flex size-8 items-center justify-center rounded-full bg-success text-sm font-bold text-primary-foreground">
                  R
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-primary-foreground">
                    RADAR
                  </p>
                  <p className="text-xs text-primary-foreground/75">
                    {mode === "expertise"
                      ? CHAT_MODES.expertise.subtitle
                      : CHAT_MODES.assistant.subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-1 text-primary-foreground/90 hover:bg-primary/90"
                  aria-label="Fermer"
                >
                  <X className="size-5" />
                </button>
              </div>
              <div className="mt-2 flex gap-1 rounded-lg bg-primary/50 p-1">
                {(["assistant", "expertise"] as ChatMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={cn(
                      "flex-1 rounded-md px-2 py-1 text-xs font-medium capitalize",
                      mode === m
                        ? "bg-card text-primary shadow-sm"
                        : "text-primary-foreground"
                    )}
                  >
                    {CHAT_MODES[m].label}
                  </button>
                ))}
              </div>
            </header>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.map((m, i) =>
                m.role === "user" ? (
                  <div key={i} className="flex justify-end">
                    <p className="max-w-[80%] rounded-2xl rounded-br-sm bg-primary px-4 py-2.5 text-sm text-primary-foreground">
                      {m.content}
                    </p>
                  </div>
                ) : (
                  <div key={i} className="flex flex-col items-start gap-1">
                    <div className="flex items-end gap-2">
                      <span
                        className={cn(
                          "flex size-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                          m.isRag
                            ? "bg-green-100 text-green-700"
                            : "bg-primary/10 text-primary"
                        )}
                      >
                        R
                      </span>
                      <div className="max-w-[80%]">
                        <p className="rounded-2xl rounded-bl-sm bg-muted px-4 py-2.5 text-sm text-foreground dark:bg-muted text-foreground">
                          {stripActionTags(m.content)}
                        </p>
                        <ChatActionButtons content={m.content} />
                        {m.sources && m.sources.length > 0 ? (
                          <div className="mt-2">
                            <p className="mb-1 text-[10px] text-muted-foreground">
                              Sources :
                            </p>
                            <div className="flex flex-wrap gap-1">
                              {m.sources.map((s, j) => (
                                <span
                                  key={j}
                                  className="rounded bg-accent/10 px-2 py-0.5 text-[10px] text-accent dark:bg-accent/15 dark:text-accent"
                                  title={`Score ${s.relevanceScore}`}
                                >
                                  {s.title}
                                </span>
                              ))}
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                )
              )}
              {loading ? (
                <div className="flex justify-start">
                  <div className="rounded-2xl bg-muted px-4 py-3 dark:bg-muted">
                    <span className="inline-flex gap-1">
                      {[0, 0.2, 0.4].map((delay) => (
                        <span
                          key={delay}
                          className="size-2 animate-bounce rounded-full bg-muted-foreground"
                          style={{ animationDelay: `${delay}s` }}
                        />
                      ))}
                    </span>
                  </div>
                </div>
              ) : null}
              <div ref={bottomRef} />
            </div>

            {showSuggestions ? (
              <div className="flex flex-wrap gap-2 px-4 pb-3">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => sendMessage(s)}
                    className="cursor-pointer rounded-full bg-primary/10 px-3 py-1.5 text-xs text-primary hover:bg-primary/10"
                  >
                    {s}
                  </button>
                ))}
              </div>
            ) : null}

            <div className="flex items-end gap-2 border-t border-border p-3 dark:border-border">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
                placeholder={
                  mode === "expertise"
                    ? "Posez une question sur la logistique…"
                    : "Posez votre question…"
                }
                className="max-h-24 min-h-[40px] flex-1 resize-none rounded-xl border-0 bg-muted px-3 py-2.5 text-sm focus:ring-2 focus:ring-ring dark:bg-muted text-foreground"
              />
              <button
                type="button"
                onClick={() => sendMessage(input)}
                disabled={!input.trim() || loading}
                className={cn(
                  "rounded-xl bg-primary p-2.5 text-primary-foreground",
                  (!input.trim() || loading) && "opacity-50"
                )}
                aria-label="Envoyer"
              >
                <Send className="size-4" />
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  )
}

function ChatActionButtons({ content }: { content: string }) {
  const actions = parseChatActions(content)
  if (actions.length === 0) return null

  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {actions.map((a, i) =>
        a.type === "ORDER" ? (
          <Link
            key={i}
            href="/orders"
            className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
          >
            Commander {a.productName}
            {a.quantity ? ` (${a.quantity})` : ""}
          </Link>
        ) : (
          <Link
            key={i}
            href="/dashboard"
            className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
          >
            Voir le rapport
          </Link>
        )
      )}
    </div>
  )
}
