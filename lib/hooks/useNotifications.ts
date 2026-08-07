"use client"

import { useCallback, useEffect, useState } from "react"
import toast from "react-hot-toast"
import { supabase } from "@/lib/supabase"
import { loadAppPreferences } from "@/lib/app-preferences"
import { useAuth } from "@/lib/hooks/useAuth"
import type { AppNotification, NotificationType } from "@/types"

interface NotificationRow {
  id: number
  user_id: string | null
  type: NotificationType
  title: string
  message: string
  metadata: Record<string, unknown> | null
  read: boolean
  created_at: string
}

function mapNotification(row: NotificationRow): AppNotification {
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    title: row.title,
    message: row.message,
    metadata: row.metadata,
    read: row.read,
    createdAt: row.created_at,
  }
}

const TOAST_BY_TYPE: Partial<
  Record<NotificationType, (title: string, message: string) => void>
> = {
  auto_transfer: (title, message) =>
    toast.success(`${title}\n${message}`, { icon: "🔄" }),
  auto_order: (title, message) =>
    toast.success(`${title}\n${message}`, { icon: "📦" }),
  stock_critical: (title, message) =>
    toast.error(`${title}\n${message}`, { icon: "⚠️" }),
  transfer_approved: (title, message) =>
    toast.success(`${title}\n${message}`),
  order_delivered: (title, message) =>
    toast.success(`${title}\n${message}`),
  agent_decision: (title, message) =>
    toast(`${title}: ${message}`, { icon: "🤖" }),
}

export function useNotifications(limit = 10) {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [loading, setLoading] = useState(true)

  const fetchNotifications = useCallback(async () => {
    setLoading(true)
    try {
      let query = supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit)

      if (user?.id) {
        query = query.or(`user_id.eq.${user.id},user_id.is.null`)
      }

      const { data, error } = await query
      if (error) throw error
      setNotifications(
        ((data ?? []) as NotificationRow[]).map(mapNotification)
      )
    } catch {
      setNotifications([])
    } finally {
      setLoading(false)
    }
  }, [user, limit])

  useEffect(() => {
    let cancelled = false
    Promise.resolve().then(() => {
      if (!cancelled) setLoading(true)
    })

    let query = supabase
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit)

    if (user?.id) {
      query = query.or(`user_id.eq.${user.id},user_id.is.null`)
    }

    query.then(
      ({ data, error }) => {
        if (cancelled) return
        if (error) {
          setNotifications([])
          setLoading(false)
          return
        }
        setNotifications(((data ?? []) as NotificationRow[]).map(mapNotification))
        setLoading(false)
      },
      () => {
        if (!cancelled) {
          setNotifications([])
          setLoading(false)
        }
      }
    )

    return () => {
      cancelled = true
    }
  }, [user?.id, limit])

  useEffect(() => {
    const channel = supabase
      .channel("notifications-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications" },
        (payload) => {
          const row = payload.new as NotificationRow
          if (user?.id && row.user_id && row.user_id !== user.id) return

          const notif = mapNotification(row)
          setNotifications((prev) => [notif, ...prev].slice(0, limit))

          const prefs = loadAppPreferences()
          const showToast = TOAST_BY_TYPE[row.type]
          if (showToast && prefs.notifyToasts) {
            showToast(row.title, row.message)
          }
        }
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [user?.id, limit])

  const unreadCount = notifications.filter((n) => !n.read).length

  const markAsRead = useCallback(async (id: number) => {
    await supabase.from("notifications").update({ read: true }).eq("id", id)
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    )
  }, [])

  const markAllAsRead = useCallback(async () => {
    const ids = notifications.filter((n) => !n.read).map((n) => n.id)
    if (ids.length === 0) return
    await supabase.from("notifications").update({ read: true }).in("id", ids)
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }, [notifications])

  return {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    refresh: fetchNotifications,
  }
}
