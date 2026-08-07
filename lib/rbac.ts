import type { Role } from "@/types"

export type AppSpace = "ops" | "manage" | "admin"

/** Home post-login par rôle (interfaces distinctes v7). */
export const ROLE_HOME: Record<Role, string> = {
  operator: "/ops",
  manager: "/manage",
  admin: "/admin",
}

/**
 * Accès par préfixe d’espace.
 * - /ops : tous les rôles authentifiés (manager/admin en consultation)
 * - /manage : manager + admin
 * - /admin : admin uniquement
 */
export const SPACE_ACCESS: Record<AppSpace, Role[]> = {
  ops: ["operator", "manager", "admin"],
  manage: ["manager", "admin"],
  admin: ["admin"],
}

/**
 * Routes legacy encore montées à la racine — garde RBAC Phase A
 * (redirigées / migrées en Phase C).
 */
export const LEGACY_ROUTE_ACCESS: { prefix: string; roles: Role[] }[] = [
  { prefix: "/users", roles: ["admin"] },
  { prefix: "/suppliers", roles: ["admin", "manager"] },
  { prefix: "/agent-log", roles: ["admin", "manager"] },
  { prefix: "/ai-showcase", roles: ["admin", "manager"] },
]

const ROLE_RANK: Record<Role, number> = {
  operator: 0,
  manager: 1,
  admin: 2,
}

export function isRole(value: unknown): value is Role {
  return value === "admin" || value === "manager" || value === "operator"
}

export function getHomeForRole(role: Role): string {
  return ROLE_HOME[role]
}

export function hasMinRole(role: Role, minRole: Role): boolean {
  return ROLE_RANK[role] >= ROLE_RANK[minRole]
}

/** Extrait le premier segment d’espace : ops | manage | admin */
export function getSpaceFromPath(pathname: string): AppSpace | null {
  const segment = pathname.split("/").filter(Boolean)[0]
  if (segment === "ops" || segment === "manage" || segment === "admin") {
    return segment
  }
  return null
}

export function canAccessSpace(role: Role, space: AppSpace): boolean {
  return SPACE_ACCESS[space].includes(role)
}

/** Vérifie l’accès à un chemin (espaces v7 + routes legacy). */
export function canAccessPath(role: Role, pathname: string): boolean {
  const space = getSpaceFromPath(pathname)
  if (space) return canAccessSpace(role, space)

  for (const rule of LEGACY_ROUTE_ACCESS) {
    if (
      pathname === rule.prefix ||
      pathname.startsWith(`${rule.prefix}/`)
    ) {
      return rule.roles.includes(role)
    }
  }

  // Routes app classiques : accessibles à tout rôle authentifié (Phase A)
  return true
}

/**
 * Cible v7 pour une route legacy.
 * Retourne null si la route n'a pas (encore) de cible dédiée.
 */
export function getLegacyRedirectTarget(
  role: Role,
  pathname: string
): string | null {
  // Déjà dans un espace v7
  if (getSpaceFromPath(pathname)) return null

  if (pathname === "/dashboard") {
    return role === "operator" ? "/ops" : "/manage"
  }

  if (pathname === "/alerts") {
    return role === "operator" ? "/ops/alerts" : "/manage/alerts"
  }

  if (pathname === "/radar") {
    return role === "operator" ? "/ops/radar" : "/manage/radar"
  }

  if (pathname === "/orders") {
    return role === "operator" ? "/ops/orders" : "/manage/orders"
  }

  if (pathname === "/warehouses") {
    return role === "operator" ? "/ops/warehouses" : "/manage/warehouses"
  }

  if (pathname === "/products") {
    return role === "operator" ? "/ops/products" : "/manage/products"
  }

  if (pathname === "/notifications") {
    return role === "operator" ? "/ops/notifications" : "/manage/notifications"
  }

  if (pathname === "/suppliers" && (role === "manager" || role === "admin")) {
    return "/manage/suppliers"
  }

  if (pathname === "/users" && role === "admin") {
    return "/admin/users"
  }

  if (pathname === "/ai-showcase" && role === "admin") {
    return "/admin/ai-showcase"
  }

  if (pathname === "/agent-log") {
    if (role === "admin") return "/admin/agent-log"
    if (role === "manager") return "/manage/agent-log"
  }

  if (pathname === "/settings") {
    if (role === "admin") return "/admin/settings"
    if (role === "manager") return "/manage/settings"
  }

  if (pathname === "/settings/account") {
    if (role === "admin") return "/admin/settings/account"
    if (role === "manager") return "/manage/settings/account"
  }

  return null
}

/** Label UI du rôle. */
export const ROLE_LABEL: Record<Role, string> = {
  admin: "Administrateur",
  manager: "Manager",
  operator: "Opérateur",
}

/** Description courte de la mission du rôle. */
export const ROLE_MISSION: Record<Role, string> = {
  operator: "Exécuter — alertes, stocks, suivi des commandes",
  manager: "Piloter — décisions, fournisseurs, agent IA, transferts",
  admin: "Gouverner — utilisateurs, paramètres, showcase IA",
}

/**
 * Shell à utiliser sur une route legacy (hors /ops|/manage|/admin)
 * pour garder le chrome du rôle jusqu’à la migration Phase C.
 */
export function shellSpaceForLegacy(role: Role, pathname: string): AppSpace {
  if (role === "operator") return "ops"
  if (role === "manager") return "manage"
  if (
    pathname.startsWith("/users") ||
    pathname.startsWith("/settings") ||
    pathname.startsWith("/ai-showcase")
  ) {
    return "admin"
  }
  return "manage"
}
