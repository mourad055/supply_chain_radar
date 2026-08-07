"use client"

import { useNotifications } from "@/lib/hooks/useNotifications"
import { cn } from "@/lib/utils"

const TYPE_ICON: Record<string, string> = {
  auto_transfer: "🔄",
  auto_order: "📦",
  stock_critical: "⚠️",
  transfer_approved: "✅",
  order_delivered: "📬",
  agent_decision: "🤖",
}

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `il y a ${mins} min`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `il y a ${hours} h`
  return new Date(iso).toLocaleDateString("fr-FR")
}

export default function NotificationsPage() {
  const { notifications, unreadCount, markAsRead, markAllAsRead, loading } =
    useNotifications(50)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl text-foreground">
            Notifications
          </h1>
          <p className="text-sm text-muted-foreground">
            {unreadCount} non lue{unreadCount > 1 ? "s" : ""}
          </p>
        </div>
        {unreadCount > 0 ? (
          <button
            type="button"
            onClick={() => void markAllAsRead()}
            className="text-sm font-medium text-primary hover:text-primary/90"
          >
            Tout marquer comme lu
          </button>
        ) : null}
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Chargement…</p>
      ) : notifications.length === 0 ? (
        <p className="rounded-xl bg-card p-8 text-center text-sm text-muted-foreground ring-1 ring-border dark:bg-card dark:ring-border">
          Aucune notification.
        </p>
      ) : (
        <ul className="space-y-2">
          {notifications.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => void markAsRead(n.id)}
                className={cn(
                  "w-full rounded-xl p-4 text-left ring-1 transition-colors",
                  n.read
                    ? "bg-card ring-border dark:bg-card dark:ring-border"
                    : "bg-accent/10 ring-accent/20 dark:bg-accent/10 dark:ring-accent/30"
                )}
              >
                <div className="flex gap-3">
                  <span className="text-lg">{TYPE_ICON[n.type] ?? "📌"}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground">
                      {n.title}
                    </p>
                    <p className="text-xs text-muted-foreground">{n.message}</p>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      {formatRelative(n.createdAt)}
                    </p>
                  </div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
