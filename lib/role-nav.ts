import type { Role } from "@/types"
import type { LucideIcon } from "lucide-react"
import {
  Bell,
  Bot,
  Home,
  LayoutDashboard,
  Package,
  Radar,
  Settings,
  ShoppingCart,
  Sparkles,
  Truck,
  Users,
  Warehouse,
} from "lucide-react"
import type { AppSpace } from "@/lib/rbac"

export type { AppSpace }

export interface SpaceNavItem {
  href: string
  label: string
  icon: LucideIcon
  showAlertBadge?: boolean
}

export const SPACE_LABEL: Record<AppSpace, string> = {
  ops: "Opérations",
  manage: "Pilotage",
  admin: "Admin",
}

export const SPACE_NAV: Record<AppSpace, SpaceNavItem[]> = {
  ops: [
    { href: "/ops", label: "Accueil", icon: Home },
    { href: "/ops/alerts", label: "Alertes", icon: Bell, showAlertBadge: true },
    { href: "/ops/radar", label: "Radar", icon: Radar },
    { href: "/ops/orders", label: "Commandes", icon: ShoppingCart },
    { href: "/ops/warehouses", label: "Entrepôts", icon: Warehouse },
    { href: "/ops/products", label: "Produits", icon: Package },
  ],
  manage: [
    { href: "/manage", label: "Accueil", icon: Home },
    { href: "/manage/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/manage/orders", label: "Commandes", icon: ShoppingCart },
    { href: "/manage/suppliers", label: "Fournisseurs", icon: Truck },
    { href: "/manage/agent-log", label: "Agent IA", icon: Bot },
    {
      href: "/manage/alerts",
      label: "Alertes",
      icon: Bell,
      showAlertBadge: true,
    },
  ],
  admin: [
    { href: "/admin", label: "Accueil", icon: Home },
    { href: "/admin/users", label: "Utilisateurs", icon: Users },
    { href: "/admin/settings", label: "Paramètres", icon: Settings },
    { href: "/admin/ai-showcase", label: "Intelligence", icon: Sparkles },
    { href: "/admin/agent-log", label: "Agent", icon: Bot },
    { href: "/manage", label: "Pilotage", icon: LayoutDashboard },
  ],
}

/** Badge shell par espace — violet pour ops, ambre pilotage, violet soft admin. */
export const SPACE_BADGE_CLASS: Record<AppSpace, string> = {
  ops: "bg-primary/10 text-primary ring-1 ring-primary/20",
  manage: "bg-foreground text-background ring-1 ring-foreground/10",
  admin: "bg-accent/10 text-accent ring-1 ring-accent/20",
}

/** Rôle « propriétaire » de l’espace (pour le badge affiché). */
export const SPACE_OWNER_ROLE: Record<AppSpace, Role> = {
  ops: "operator",
  manage: "manager",
  admin: "admin",
}
