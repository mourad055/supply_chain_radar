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
  /** Rôles autorisés (défaut : tous) */
  roles?: Role[]
  showAlertBadge?: boolean
  badge?: string
  cyanActive?: boolean
  /** Affiché directement dans la barre (desktop lg+) */
  primary?: boolean
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    primary: true,
  },
  {
    href: "/radar",
    label: "Radar 3D",
    icon: Radar,
    badge: "3D",
    cyanActive: true,
    primary: true,
  },
  {
    href: "/alerts",
    label: "Alertes",
    icon: Bell,
    showAlertBadge: true,
    primary: true,
  },
  {
    href: "/orders",
    label: "Commandes",
    icon: ShoppingCart,
    primary: true,
  },
  { href: "/warehouses", label: "Entrepôts", icon: Warehouse },
  { href: "/products", label: "Produits", icon: Package },
  {
    href: "/suppliers",
    label: "Fournisseurs",
    icon: Truck,
    roles: ["admin", "manager"],
  },
  {
    href: "/ai-showcase",
    label: "Intelligence",
    icon: Sparkles,
    roles: ["admin", "manager"],
  },
  {
    href: "/agent-log",
    label: "Agent IA",
    icon: Bot,
    roles: ["admin", "manager"],
  },
  {
    href: "/users",
    label: "Utilisateurs",
    icon: Users,
    roles: ["admin"],
  },
]

function canSeeNavItem(item: NavItem, role: Role | undefined): boolean {
  if (!item.roles || item.roles.length === 0) return true
  if (!role) return false
  return item.roles.includes(role)
}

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
  "inline-flex size-9 shrink-0 items-center justify-center rounded-lg p-0 text-muted-foreground transition-colors hover:bg-card hover:text-foreground hover:shadow-sm dark:text-muted-foreground dark:hover:bg-muted dark:hover:text-foreground"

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
          ? "font-semibold text-accent dark:text-accent"
          : isActive
            ? "font-semibold text-primary dark:text-primary"
            : "text-muted-foreground hover:bg-muted hover:text-foreground dark:text-muted-foreground dark:hover:bg-muted dark:hover:text-foreground",
        className
      )}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {showLabel ? <span>{item.label}</span> : null}
      {item.badge ? (
        <span className="rounded-full bg-accent/20 px-1.5 text-[10px] font-medium text-accent dark:text-accent">
          {item.badge}
        </span>
      ) : null}
      {item.href === "/agent-log" && agentLive ? (
        <span className="relative inline-flex items-center gap-1 rounded-full bg-success/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary dark:text-primary">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-success" />
          </span>
          LIVE
        </span>
      ) : null}
      {item.href === "/ai-showcase" && showLabel ? (
        <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary dark:bg-primary/15 dark:text-primary">
          4 modules
        </span>
      ) : null}
      {item.showAlertBadge && alertCount > 0 ? (
        <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-medium text-primary-foreground">
          {alertCount > 9 ? "9+" : alertCount}
        </span>
      ) : null}
      {isActive && showLabel ? (
        <span
          className={cn(
            "absolute bottom-0 left-3 right-3 h-0.5 rounded-full",
            item.cyanActive ? "bg-accent" : "bg-primary"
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
  const role = profile?.role
  const visibleItems = NAV_ITEMS.filter((item) => canSeeNavItem(item, role))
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

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-card/95 shadow-sm backdrop-blur-sm dark:border-border dark:bg-card/95">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-2 px-3 sm:gap-4 sm:px-4 lg:px-6">
        <Link href="/dashboard" className="flex shrink-0 items-center">
          <ScrLogo size={36} showWordmark className="hidden sm:flex" />
          <ScrLogo size={36} className="sm:hidden" />
        </Link>

        <div className="mx-1 hidden h-5 w-px bg-border dark:bg-muted lg:block" />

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
                    ? "bg-muted font-semibold text-foreground dark:bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground dark:text-muted-foreground dark:hover:bg-muted"
                )}
                aria-expanded={moreNavOpen}
                aria-haspopup="true"
                aria-label="Autres sections"
              >
                <Menu className="h-4 w-4" />
                <span>Plus</span>
                {agentStatus === "running" ? (
                  <span className="relative ml-0.5 flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
                  </span>
                ) : null}
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 text-muted-foreground transition-transform",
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
                    className="absolute left-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border border-border bg-card py-1.5 shadow-lg ring-1 ring-border dark:border-border dark:bg-card dark:ring-border"
                  >
                    <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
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
                              ? "bg-primary/10 text-primary dark:bg-primary/15 dark:text-primary"
                              : "text-muted-foreground hover:bg-muted dark:text-muted-foreground dark:hover:bg-muted"
                          )}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          <span className="flex-1">{item.label}</span>
                          {item.href === "/agent-log" &&
                          agentStatus === "running" ? (
                            <span className="relative inline-flex items-center gap-1 rounded-full bg-success/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                              <span className="relative flex h-1.5 w-1.5">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
                                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-success" />
                              </span>
                              LIVE
                            </span>
                          ) : null}
                          {item.href === "/ai-showcase" ? (
                            <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary dark:bg-primary/15 dark:text-primary">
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

        <div className="ml-auto flex items-center gap-3 sm:gap-4 lg:gap-6 lg:border-l lg:border-border lg:pl-6 dark:lg:border-border">
          <div className="relative hidden lg:block">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              placeholder="Rechercher…"
              className="w-40 rounded-xl border border-border bg-muted py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground transition-all duration-300 focus:w-52 focus:border-primary focus:ring-2 focus:ring-ring/30 dark:border-border dark:bg-muted text-foreground xl:w-44 xl:focus:w-56"
            />
          </div>

          <button
            type="button"
            onClick={() => setSearchOpen((o) => !o)}
            className={cn(
              navActionIconClass,
              "hidden rounded-xl border border-border bg-muted md:inline-flex lg:hidden dark:border-border dark:bg-muted"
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
                <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-danger text-[10px] font-medium text-primary-foreground ring-2 ring-card dark:ring-card">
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
                  className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-xl border border-border bg-card shadow-xl ring-1 ring-border dark:border-border dark:bg-card dark:ring-border"
                >
                  <div className="flex items-center justify-between border-b border-border px-4 py-3 dark:border-border">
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
                    <AnimatePresence initial={false}>
                      {notifications.length === 0 ? (
                        <li className="px-4 py-6 text-center text-xs text-muted-foreground">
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
                                "w-full px-4 py-3 text-left transition-colors hover:bg-muted dark:hover:bg-muted",
                                !n.read && "bg-accent/10/80 dark:bg-accent/10"
                              )}
                            >
                              <p className="text-sm font-medium text-foreground">
                                {n.title}
                              </p>
                              <p className="text-xs text-muted-foreground line-clamp-2">
                                {n.message}
                              </p>
                            </button>
                          </motion.li>
                        ))
                      )}
                    </AnimatePresence>
                  </ul>
                  <div className="border-t border-border px-4 py-2 dark:border-border">
                    <Link
                      href="/notifications"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs font-medium text-primary hover:text-primary/90"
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
              className="hidden shrink-0 rounded-full bg-warning/15 px-2.5 py-1 text-[10px] font-medium text-warning md:inline"
              title="Mode hors-ligne"
            >
              Hors ligne
            </span>
          ) : null}

          <ThemeToggle
            className={cn(
              navActionIconClass,
              "rounded-xl border border-border bg-muted dark:border-border dark:bg-muted"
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
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-transparent py-1 pl-1 pr-2.5 transition-colors hover:border-border hover:bg-muted dark:hover:border-border dark:hover:bg-muted/80 lg:gap-3 lg:pr-3"
              >
                <span className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary ring-2 ring-card dark:bg-primary/15 dark:text-primary dark:ring-card">
                  {initials(displayName, displayEmail)}
                </span>
                <div className="hidden min-w-0 text-left md:block lg:max-w-[140px]">
                  <p className="truncate text-sm font-medium text-foreground text-foreground">
                    {displayName}
                  </p>
                  <p className="truncate text-xs capitalize text-muted-foreground">
                    {profile ? ROLE_LABEL[profile.role] : "—"}
                  </p>
                </div>
                <ChevronDown className="hidden h-4 w-4 shrink-0 text-muted-foreground lg:block" />
              </button>

              {profileOpen ? (
                <div className="absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-xl border border-border bg-card py-1 shadow-lg ring-1 ring-border dark:border-border dark:bg-card dark:ring-border">
                  <Link
                    href="/settings/account"
                    className="flex w-full items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-muted dark:text-muted-foreground dark:hover:bg-muted"
                    onClick={() => setProfileOpen(false)}
                  >
                    <User className="h-4 w-4" />
                    Mon profil
                  </Link>
                  <Link
                    href="/settings"
                    className="flex w-full items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-muted dark:text-muted-foreground dark:hover:bg-muted"
                    onClick={() => setProfileOpen(false)}
                  >
                    <Settings className="h-4 w-4" />
                    Paramètres
                  </Link>
                  <div className="my-1 border-t border-border dark:border-border" />
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false)
                      signOut()
                    }}
                    className="flex w-full items-center gap-2 px-4 py-2 text-sm text-danger hover:bg-danger/10 dark:hover:bg-danger/10"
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
              "ml-1 text-muted-foreground sm:ml-2 lg:hidden dark:text-muted-foreground"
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
            className="overflow-hidden border-b border-border bg-card px-4 py-3 dark:border-border dark:bg-card md:block lg:hidden"
          >
            <div className="relative mx-auto max-w-[1440px]">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                autoFocus
                placeholder="Rechercher…"
                className="w-full rounded-lg border border-border bg-muted py-2.5 pl-10 pr-10 text-sm focus:ring-2 focus:ring-ring dark:border-border dark:bg-muted text-foreground"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted"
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
            className="overflow-hidden border-b border-border bg-card dark:border-border dark:bg-card lg:hidden"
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
                        ? "bg-accent/10 text-accent dark:bg-accent/15 dark:text-accent"
                        : isActive
                          ? "bg-primary/10 text-primary dark:bg-primary/15"
                          : "text-muted-foreground dark:text-muted-foreground"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                    {item.badge ? (
                      <span className="rounded-full bg-accent/20 px-1.5 text-[10px] font-medium text-accent">
                        {item.badge}
                      </span>
                    ) : null}
                    {item.href === "/agent-log" && agentStatus === "running" ? (
                      <span className="relative inline-flex items-center gap-1 rounded-full bg-success/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
                          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-success" />
                        </span>
                        LIVE
                      </span>
                    ) : null}
                    {item.href === "/ai-showcase" ? (
                      <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary dark:bg-primary/15 dark:text-primary">
                        4 modules
                      </span>
                    ) : null}
                    {item.showAlertBadge && alertCount > 0 ? (
                      <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1.5 text-[10px] font-medium text-primary-foreground">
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
  )
}
