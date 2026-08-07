"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { AnimatePresence, motion } from "framer-motion"
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Settings,
  User,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { ScrLogo } from "@/components/shared/scr-logo"
import { ThemeToggle } from "@/components/shared/theme-toggle"
import { useAuth } from "@/lib/hooks/useAuth"
import { useAlerts } from "@/lib/hooks/useSupabase"
import { useNotifications } from "@/lib/hooks/useNotifications"
import { useOnlineStatus } from "@/lib/offline-cache"
import { ROLE_LABEL, ROLE_MISSION, getHomeForRole } from "@/lib/rbac"
import {
  SPACE_BADGE_CLASS,
  SPACE_LABEL,
  SPACE_NAV,
  type AppSpace,
} from "@/lib/role-nav"
import type { Role } from "@/types"

function initials(name: string, email: string): string {
  const base = name.trim() || email
  const parts = base.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return base.slice(0, 2).toUpperCase()
}

function isNavActive(pathname: string, href: string, spaceHome: string): boolean {
  if (href === spaceHome) return pathname === href
  return pathname === href || pathname.startsWith(`${href}/`)
}

interface RoleShellProps {
  space: AppSpace
  children: React.ReactNode
}

/**
 * Shell sticky par espace métier (ops / manage / admin).
 * Remplace la Navbar générique dans les layouts d’espace.
 */
export function RoleShell({ space, children }: RoleShellProps) {
  const pathname = usePathname()
  const { user, profile, signOut } = useAuth()
  const { data: alerts } = useAlerts()
  const { notifications, unreadCount, markAsRead, markAllAsRead } =
    useNotifications(10)
  const online = useOnlineStatus()

  const [mobileOpen, setMobileOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const notifRef = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)

  const navItems = SPACE_NAV[space]
  const spaceHome = `/${space}`
  const role: Role = profile?.role ?? "operator"
  const alertCount = alerts.length
  const displayName = profile?.fullName || user?.email || "Utilisateur"
  const displayEmail = user?.email ?? ""
  const isRadarRoute =
    pathname.startsWith("/radar") ||
    pathname.startsWith("/ops/radar") ||
    pathname.startsWith("/manage/radar")
  const notificationsHref =
    space === "ops" ? "/ops/notifications" : "/manage/notifications"
  const accountHref =
    space === "admin"
      ? "/admin/settings/account"
      : space === "manage"
        ? "/manage/settings/account"
        : "/settings/account"

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      const t = e.target as Node
      if (notifRef.current && !notifRef.current.contains(t)) setNotifOpen(false)
      if (profileRef.current && !profileRef.current.contains(t))
        setProfileOpen(false)
    }
    if (notifOpen || profileOpen) {
      document.addEventListener("mousedown", onDocClick)
    }
    return () => document.removeEventListener("mousedown", onDocClick)
  }, [notifOpen, profileOpen])

  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  return (
    <div className="min-h-screen overflow-x-clip bg-background">
      {!online ? (
        <div className="bg-warning py-2 text-center text-sm text-background">
          Mode hors-ligne — données en cache local
        </div>
      ) : null}

      <header className="sticky top-0 z-50 border-b border-border bg-card/95 shadow-[var(--shadow-card)] backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[var(--scr-content-width)] items-center gap-2 px-[var(--scr-page-padding-x)] sm:gap-3 lg:h-[3.75rem]">
          <Link href={spaceHome} className="flex shrink-0 items-center gap-2">
            <ScrLogo size={32} className="sm:hidden" />
            <ScrLogo size={32} showWordmark className="hidden sm:flex" />
          </Link>

          <span
            className={cn(
              "hidden shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide sm:inline-flex",
              SPACE_BADGE_CLASS[space]
            )}
            title={ROLE_MISSION[role]}
          >
            {SPACE_LABEL[space]} · {ROLE_LABEL[role]}
          </span>

          <nav className="ml-1 hidden min-w-0 flex-1 items-center gap-0.5 overflow-x-auto lg:flex">
            {navItems.map((item) => {
              const active = isNavActive(pathname, item.href, spaceHome)
              const Icon = item.icon
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                    active
                      ? "text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                  {item.showAlertBadge && alertCount > 0 ? (
                    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-medium text-background">
                      {alertCount > 9 ? "9+" : alertCount}
                    </span>
                  ) : null}
                  {active ? (
                    <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-primary" />
                  ) : null}
                </Link>
              )
            })}
          </nav>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Notifications"
              >
                <Bell className="h-[18px] w-[18px]" />
                {unreadCount > 0 ? (
                  <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-danger text-[10px] font-medium text-background ring-2 ring-card">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                ) : null}
              </button>
              <AnimatePresence>
                {notifOpen ? (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-xl border border-border bg-card shadow-lg"
                  >
                    <div className="flex items-center justify-between border-b border-border px-4 py-3">
                      <p className="text-sm font-semibold text-foreground">
                        Notifications
                      </p>
                      {unreadCount > 0 ? (
                        <button
                          type="button"
                          onClick={() => void markAllAsRead()}
                          className="text-xs text-primary hover:underline"
                        >
                          Tout marquer lu
                        </button>
                      ) : null}
                    </div>
                    <ul className="max-h-72 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <li className="px-4 py-6 text-center text-xs text-muted-foreground">
                          Aucune notification
                        </li>
                      ) : (
                        notifications.map((n) => (
                          <li key={n.id}>
                            <button
                              type="button"
                              onClick={() => void markAsRead(n.id)}
                              className={cn(
                                "w-full px-4 py-3 text-left hover:bg-muted",
                                !n.read && "bg-accent/10"
                              )}
                            >
                              <p className="text-sm font-medium text-foreground">
                                {n.title}
                              </p>
                              <p className="line-clamp-2 text-xs text-muted-foreground">
                                {n.message}
                              </p>
                            </button>
                          </li>
                        ))
                      )}
                    </ul>
                    <div className="border-t border-border px-4 py-2">
                      <Link
                        href={notificationsHref}
                        onClick={() => setNotifOpen(false)}
                        className="text-xs font-medium text-primary"
                      >
                        Voir toutes
                      </Link>
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            <ThemeToggle className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted" />

            {user ? (
              <div className="relative hidden sm:block" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen((o) => !o)}
                  className="flex items-center gap-2 rounded-xl py-1 pl-1 pr-2 hover:bg-muted"
                >
                  <span className="flex size-8 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                    {initials(displayName, displayEmail)}
                  </span>
                  <ChevronDown className="hidden h-4 w-4 text-muted-foreground lg:block" />
                </button>
                {profileOpen ? (
                  <div className="absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-xl border border-border bg-card py-1 shadow-lg">
                    <p className="px-4 py-2 text-xs text-muted-foreground">
                      {ROLE_LABEL[role]}
                    </p>
                    <Link
                      href={accountHref}
                      className="flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-muted"
                      onClick={() => setProfileOpen(false)}
                    >
                      <User className="h-4 w-4" />
                      Mon profil
                    </Link>
                    <Link
                      href={getHomeForRole(role)}
                      className="flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-muted"
                      onClick={() => setProfileOpen(false)}
                    >
                      <Settings className="h-4 w-4" />
                      Mon espace
                    </Link>
                    <div className="my-1 border-t border-border" />
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false)
                        void signOut()
                      }}
                      className="flex w-full items-center gap-2 px-4 py-2 text-sm text-danger hover:bg-danger/10"
                    >
                      <LogOut className="h-4 w-4" />
                      Déconnexion
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted lg:hidden"
              aria-label={mobileOpen ? "Fermer le menu" : "Ouvrir le menu"}
            >
              {mobileOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileOpen ? (
            <motion.nav
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-border bg-card lg:hidden"
            >
              <div className="space-y-1 px-3 py-3">
                <p
                  className={cn(
                    "mb-2 inline-flex rounded-md px-2.5 py-0.5 text-[10px] font-bold uppercase",
                    SPACE_BADGE_CLASS[space]
                  )}
                >
                  {SPACE_LABEL[space]} · {ROLE_LABEL[role]}
                </p>
                {navItems.map((item) => {
                  const active = isNavActive(pathname, item.href, spaceHome)
                  const Icon = item.icon
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium",
                        active
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                      {item.showAlertBadge && alertCount > 0 ? (
                        <span className="ml-auto rounded-full bg-danger px-1.5 text-[10px] text-background">
                          {alertCount}
                        </span>
                      ) : null}
                    </Link>
                  )
                })}
                {user ? (
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-danger"
                  >
                    <LogOut className="h-4 w-4" />
                    Déconnexion
                  </button>
                ) : null}
              </div>
            </motion.nav>
          ) : null}
        </AnimatePresence>
      </header>

      {isRadarRoute ? (
        <main className="w-full">{children}</main>
      ) : (
        <motion.main
          key={pathname}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="mx-auto w-full max-w-[var(--scr-content-width)] px-[var(--scr-page-padding-x)] py-[var(--scr-page-padding-y)] pb-20 lg:pb-6"
        >
          {children}
        </motion.main>
      )}
    </div>
  )
}
