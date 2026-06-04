"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { AnimatePresence, motion } from "framer-motion"
import {
  LayoutDashboard,
  Warehouse,
  Bell,
  Users,
  ShoppingCart,
  Package,
  LogOut,
  Search,
  ChevronDown,
  User,
  Settings,
  Menu,
  X,
  Sparkles,
  Truck,
  Radar,
  Bot,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { ScrLogo } from "@/components/shared/scr-logo"
import { useAuth } from "@/lib/hooks/useAuth"
import { useAlerts } from "@/lib/hooks/useSupabase"
import { useNotifications } from "@/lib/hooks/useNotifications"
import { getSupplyChainAgent } from "@/lib/agent/supply-chain-agent"
import { ThemeToggle } from "@/components/shared/theme-toggle"
import { useOnlineStatus } from "@/lib/offline-cache"
import type { Role } from "@/types"

interface NavItem {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  adminOnly?: boolean
  showAlertBadge?: boolean
  badge?: string
  cyanActive?: boolean
  /** Affiché directement dans la barre (desktop lg+) */
  primary?: boolean
}

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, primary: true },
  {
    href: "/radar",
    label: "Radar 3D",
    icon: Radar,
    badge: "3D",
    cyanActive: true,
    primary: true,
  },
  { href: "/warehouses", label: "Entrepôts", icon: Warehouse },
  { href: "/products", label: "Produits", icon: Package },
  { href: "/orders", label: "Commandes", icon: ShoppingCart },
  { href: "/suppliers", label: "Fournisseurs", icon: Truck },
  { href: "/ai-showcase", label: "Intelligence", icon: Sparkles },
  { href: "/agent-log", label: "Agent IA", icon: Bot },
  {
    href: "/alerts",
    label: "Alertes",
    icon: Bell,
    showAlertBadge: true,
    primary: true,
  },
  { href: "/users", label: "Utilisateurs", icon: Users, adminOnly: true },
]

const ROLE_LABEL: Record<Role, string> = {
  admin: "Administrateur",
  manager: "Manager",
  operator: "Opérateur",
}

function initials(name: string, email: string): string {
  const base = name.trim() || email
  const parts = base.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return base.slice(0, 2).toUpperCase()
}

function isNavActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`)
}

/** Boutons icône de la barre d’actions (taille et hover homogènes). */
const navActionIconClass =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-lg p-0 text-gray-500 transition-colors hover:bg-white hover:text-gray-700 hover:shadow-sm dark:text-gray-400 dark:hover:bg-gray-700/90 dark:hover:text-gray-100"

interface NavLinkProps {
  item: NavItem
  pathname: string
  alertCount: number
  showLabel?: boolean
  onNavigate?: () => void
  className?: string
  agentLive?: boolean
}

function NavLink({
  item,
  pathname,
  alertCount,
  showLabel = true,
  onNavigate,
  className,
  agentLive = false,
}: NavLinkProps) {
  const isActive = isNavActive(pathname, item.href)
  const Icon = item.icon

  return (
    <Link
      href={item.href}
      title={item.label}
      onClick={onNavigate}
      className={cn(
        "relative flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors duration-150 xl:px-3",
        isActive && item.cyanActive
          ? "font-semibold text-cyan-500 dark:text-cyan-400"
          : isActive
            ? "font-semibold text-emerald-600 dark:text-emerald-400"
            : "text-gray-500 hover:bg-gray-50 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200",
        className
      )}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {showLabel ? <span>{item.label}</span> : null}
      {item.badge ? (
        <span className="rounded-full bg-cyan-500/20 px-1.5 text-[10px] font-medium text-cyan-500 dark:text-cyan-400">
          {item.badge}
        </span>
      ) : null}
      {item.href === "/agent-log" && agentLive ? (
        <span className="relative inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
          </span>
          LIVE
        </span>
      ) : null}
      {item.href === "/ai-showcase" && showLabel ? (
        <span className="rounded-full bg-purple-100 px-1.5 py-0.5 text-[10px] font-medium text-purple-700 dark:bg-purple-950 dark:text-purple-300">
          4 modules
        </span>
      ) : null}
      {item.showAlertBadge && alertCount > 0 ? (
        <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-medium text-white">
          {alertCount > 9 ? "9+" : alertCount}
        </span>
      ) : null}
      {isActive && showLabel ? (
        <span
          className={cn(
            "absolute bottom-0 left-3 right-3 h-0.5 rounded-full",
            item.cyanActive ? "bg-cyan-400" : "bg-emerald-600"
          )}
        />
      ) : null}
    </Link>
  )
}

export function Navbar() {
  const pathname = usePathname()
  const { user, profile, signOut } = useAuth()
  const { data: alerts } = useAlerts()
  const [profileOpen, setProfileOpen] = useState(false)
  const [moreNavOpen, setMoreNavOpen] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const profileRef = useRef<HTMLDivElement>(null)
  const moreNavRef = useRef<HTMLDivElement>(null)
  const notifRef = useRef<HTMLDivElement>(null)

  const { notifications, unreadCount, markAsRead, markAllAsRead } =
    useNotifications(10)
  const [agentStatus, setAgentStatus] = useState<
    "running" | "idle" | "analyzing"
  >("idle")

  useEffect(() => {
    const agent = getSupplyChainAgent()
    const tick = () => setAgentStatus(agent.getStatus())
    tick()
    const id = setInterval(tick, 4000)
    return () => clearInterval(id)
  }, [])

  const alertCount = alerts.length
  const online = useOnlineStatus()
  const isAdmin = profile?.role === "admin"
  const visibleItems = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin)
  const primaryItems = visibleItems.filter((item) => item.primary)
  const moreItems = visibleItems.filter((item) => !item.primary)
  const isMoreSectionActive = moreItems.some((item) =>
    isNavActive(pathname, item.href)
  )
  const displayName = profile?.fullName || user?.email || "Utilisateur"
  const displayEmail = user?.email ?? ""

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      const target = e.target as Node
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false)
      }
      if (moreNavRef.current && !moreNavRef.current.contains(target)) {
        setMoreNavOpen(false)
      }
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false)
      }
    }
    if (profileOpen || moreNavOpen || notifOpen) {
      document.addEventListener("mousedown", onDocClick)
    }
    return () => document.removeEventListener("mousedown", onDocClick)
  }, [profileOpen, moreNavOpen, notifOpen])

  useEffect(() => {
    setMoreNavOpen(false)
    setMobileNavOpen(false)
  }, [pathname])

  return (
    <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/95 shadow-sm backdrop-blur-sm dark:border-gray-800 dark:bg-gray-900/95">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-2 px-3 sm:gap-4 sm:px-4 lg:px-6">
        <Link href="/dashboard" className="flex shrink-0 items-center">
          <ScrLogo size={36} showWordmark className="hidden sm:flex" />
          <ScrLogo size={36} className="sm:hidden" />
        </Link>

        <div className="mx-1 hidden h-5 w-px bg-gray-200 dark:bg-gray-700 lg:block" />

        {/* Desktop : liens principaux + menu « Plus » */}
        <nav className="hidden min-w-0 flex-1 items-center gap-1 lg:flex">
          {primaryItems.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              pathname={pathname}
              alertCount={alertCount}
            />
          ))}

          {moreItems.length > 0 ? (
            <div className="relative ml-1" ref={moreNavRef}>
              <button
                type="button"
                onClick={() => setMoreNavOpen((o) => !o)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors xl:px-3",
                  isMoreSectionActive || moreNavOpen
                    ? "bg-gray-100 font-semibold text-gray-900 dark:bg-gray-800 dark:text-white"
                    : "text-gray-500 hover:bg-gray-50 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-800"
                )}
                aria-expanded={moreNavOpen}
                aria-haspopup="true"
                aria-label="Autres sections"
              >
                <Menu className="h-4 w-4" />
                <span>Plus</span>
                {agentStatus === "running" ? (
                  <span className="relative ml-0.5 flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                  </span>
                ) : null}
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 text-gray-400 transition-transform",
                    moreNavOpen && "rotate-180"
                  )}
                />
              </button>

              <AnimatePresence>
                {moreNavOpen ? (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.15 }}
                    className="absolute left-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border border-gray-100 bg-white py-1.5 shadow-lg ring-1 ring-gray-100 dark:border-gray-800 dark:bg-gray-900 dark:ring-gray-800"
                  >
                    <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                      Navigation
                    </p>
                    {moreItems.map((item) => {
                      const isActive = isNavActive(pathname, item.href)
                      const Icon = item.icon
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMoreNavOpen(false)}
                          className={cn(
                            "mx-1.5 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium",
                            isActive
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                              : "text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800"
                          )}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          <span className="flex-1">{item.label}</span>
                          {item.href === "/agent-log" &&
                          agentStatus === "running" ? (
                            <span className="relative inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-600">
                              <span className="relative flex h-1.5 w-1.5">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                              </span>
                              LIVE
                            </span>
                          ) : null}
                          {item.href === "/ai-showcase" ? (
                            <span className="rounded-full bg-purple-100 px-1.5 py-0.5 text-[10px] font-medium text-purple-700 dark:bg-purple-950 dark:text-purple-300">
                              4
                            </span>
                          ) : null}
                        </Link>
                      )
                    })}
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          ) : null}
        </nav>

        <div className="ml-auto flex items-center gap-3 sm:gap-4 lg:gap-6 lg:border-l lg:border-gray-100 lg:pl-6 dark:lg:border-gray-800">
          <div className="relative hidden lg:block">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              placeholder="Rechercher…"
              className="w-40 rounded-xl border border-gray-100 bg-gray-50 py-2 pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 transition-all duration-300 focus:w-52 focus:border-emerald-200 focus:ring-2 focus:ring-emerald-500/30 dark:border-gray-700 dark:bg-gray-800 dark:text-white xl:w-44 xl:focus:w-56"
            />
          </div>

          <button
            type="button"
            onClick={() => setSearchOpen((o) => !o)}
            className={cn(
              navActionIconClass,
              "hidden rounded-xl border border-gray-100 bg-gray-50/90 md:inline-flex lg:hidden dark:border-gray-700/80 dark:bg-gray-800/50"
            )}
            aria-label="Rechercher"
          >
            <Search className="h-[18px] w-[18px]" />
          </button>

          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((o) => !o)}
              className={cn(navActionIconClass, "relative")}
              aria-label="Notifications"
              aria-expanded={notifOpen}
            >
              <Bell className="h-[18px] w-[18px]" />
              {unreadCount > 0 ? (
                <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-medium text-white ring-2 ring-white dark:ring-gray-900">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              ) : null}
            </button>

            <AnimatePresence>
              {notifOpen ? (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-xl border border-gray-100 bg-white shadow-xl ring-1 ring-gray-100 dark:border-gray-800 dark:bg-gray-900 dark:ring-gray-800"
                >
                  <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 dark:border-gray-800">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      Notifications
                    </p>
                    {unreadCount > 0 ? (
                      <button
                        type="button"
                        onClick={() => void markAllAsRead()}
                        className="text-xs text-emerald-600 hover:underline"
                      >
                        Tout marquer lu
                      </button>
                    ) : null}
                  </div>
                  <ul className="max-h-72 overflow-y-auto">
                    <AnimatePresence initial={false}>
                      {notifications.length === 0 ? (
                        <li className="px-4 py-6 text-center text-xs text-gray-400">
                          Aucune notification
                        </li>
                      ) : (
                        notifications.map((n) => (
                          <motion.li
                            key={n.id}
                            initial={{ opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                          >
                            <button
                              type="button"
                              onClick={() => void markAsRead(n.id)}
                              className={cn(
                                "w-full px-4 py-3 text-left transition-colors hover:bg-gray-50 dark:hover:bg-gray-800",
                                !n.read && "bg-blue-50/80 dark:bg-blue-950/30"
                              )}
                            >
                              <p className="text-sm font-medium text-gray-900 dark:text-white">
                                {n.title}
                              </p>
                              <p className="text-xs text-gray-500 line-clamp-2">
                                {n.message}
                              </p>
                            </button>
                          </motion.li>
                        ))
                      )}
                    </AnimatePresence>
                  </ul>
                  <div className="border-t border-gray-100 px-4 py-2 dark:border-gray-800">
                    <Link
                      href="/notifications"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs font-medium text-emerald-600 hover:text-emerald-700"
                    >
                      Voir toutes les notifications
                    </Link>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>

          {!online ? (
            <span
              className="hidden shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-medium text-amber-800 md:inline"
              title="Mode hors-ligne"
            >
              Hors ligne
            </span>
          ) : null}

          <ThemeToggle
            className={cn(
              navActionIconClass,
              "rounded-xl border border-gray-100 bg-gray-50/90 dark:border-gray-700/80 dark:bg-gray-800/50"
            )}
          />

          {user ? (
            <div
              className="relative hidden sm:ml-2 sm:block md:ml-4 lg:ml-6"
              ref={profileRef}
            >
              <button
                type="button"
                onClick={() => setProfileOpen((o) => !o)}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-transparent py-1 pl-1 pr-2.5 transition-colors hover:border-gray-100 hover:bg-gray-50 dark:hover:border-gray-700 dark:hover:bg-gray-800/80 lg:gap-3 lg:pr-3"
              >
                <span className="flex size-9 items-center justify-center rounded-full bg-emerald-100 text-xs font-semibold text-emerald-700 ring-2 ring-white dark:bg-emerald-950 dark:text-emerald-400 dark:ring-gray-900">
                  {initials(displayName, displayEmail)}
                </span>
                <div className="hidden min-w-0 text-left md:block lg:max-w-[140px]">
                  <p className="truncate text-sm font-medium text-gray-700 dark:text-white">
                    {displayName}
                  </p>
                  <p className="truncate text-xs capitalize text-gray-400">
                    {profile ? ROLE_LABEL[profile.role] : "—"}
                  </p>
                </div>
                <ChevronDown className="hidden h-4 w-4 shrink-0 text-gray-400 lg:block" />
              </button>

              {profileOpen ? (
                <div className="absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-xl border border-gray-100 bg-white py-1 shadow-lg ring-1 ring-gray-100 dark:border-gray-800 dark:bg-gray-900 dark:ring-gray-800">
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800"
                    onClick={() => setProfileOpen(false)}
                  >
                    <User className="h-4 w-4" />
                    Mon profil
                  </button>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800"
                    onClick={() => setProfileOpen(false)}
                  >
                    <Settings className="h-4 w-4" />
                    Paramètres
                  </button>
                  <div className="my-1 border-t border-gray-100 dark:border-gray-800" />
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false)
                      signOut()
                    }}
                    className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <LogOut className="h-4 w-4" />
                    Déconnexion
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Mobile / tablette : menu complet */}
          <button
            type="button"
            onClick={() => setMobileNavOpen((o) => !o)}
            className={cn(
              navActionIconClass,
              "ml-1 text-gray-600 sm:ml-2 lg:hidden dark:text-gray-300"
            )}
            aria-label={mobileNavOpen ? "Fermer le menu" : "Ouvrir le menu"}
            aria-expanded={mobileNavOpen}
          >
            {mobileNavOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {searchOpen ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-b border-gray-100 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900 md:block lg:hidden"
          >
            <div className="relative mx-auto max-w-[1440px]">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                autoFocus
                placeholder="Rechercher…"
                className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-10 text-sm focus:ring-2 focus:ring-emerald-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 hover:bg-gray-100"
                aria-label="Fermer la recherche"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {mobileNavOpen ? (
          <motion.nav
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-b border-gray-100 bg-white dark:border-gray-800 dark:bg-gray-900 lg:hidden"
          >
            <div className="space-y-1 px-4 py-3">
              {visibleItems.map((item) => {
                const isActive = isNavActive(pathname, item.href)
                const Icon = item.icon
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileNavOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium",
                      isActive && item.cyanActive
                        ? "bg-cyan-50 text-cyan-600 dark:bg-cyan-950/50 dark:text-cyan-400"
                        : isActive
                          ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50"
                          : "text-gray-600 dark:text-gray-400"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                    {item.badge ? (
                      <span className="rounded-full bg-cyan-500/20 px-1.5 text-[10px] font-medium text-cyan-500">
                        {item.badge}
                      </span>
                    ) : null}
                    {item.href === "/agent-log" && agentStatus === "running" ? (
                      <span className="relative inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-600">
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        </span>
                        LIVE
                      </span>
                    ) : null}
                    {item.href === "/ai-showcase" ? (
                      <span className="rounded-full bg-purple-100 px-1.5 py-0.5 text-[10px] font-medium text-purple-700 dark:bg-purple-950 dark:text-purple-300">
                        4 modules
                      </span>
                    ) : null}
                    {item.showAlertBadge && alertCount > 0 ? (
                      <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-medium text-white">
                        {alertCount > 9 ? "9+" : alertCount}
                      </span>
                    ) : null}
                  </Link>
                )
              })}
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false)
                    signOut()
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-500"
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
  )
}
