"use client"

import { usePathname } from "next/navigation"
import { motion } from "framer-motion"
import { Navbar } from "@/components/shared/navbar"
import { Chatbot } from "@/components/chat/chatbot"
import { StockSimulator } from "@/components/demo/stock-simulator"
import { RoleShell } from "@/components/shell/role-shell"
import { useAuth } from "@/lib/hooks/useAuth"
import { getCacheTimestamp, useOnlineStatus } from "@/lib/offline-cache"
import {
  getSpaceFromPath,
  shellSpaceForLegacy,
  type AppSpace,
} from "@/lib/rbac"

function OfflineBanner() {
  const online = useOnlineStatus()
  const ts = getCacheTimestamp("predictions_v4")

  if (online) return null

  const label = ts
    ? new Date(ts).toLocaleString("fr-FR")
    : "cache local"

  return (
    <div className="bg-warning py-2 text-center text-sm text-background">
      Mode hors-ligne — Données du {label}
    </div>
  )
}

function RoleExtras({ space }: { space: AppSpace }) {
  return (
    <>
      {(space === "ops" || space === "manage") && <Chatbot />}
      {/* Simulateur de crise : admin uniquement (Phase D) */}
      {space === "admin" && <StockSimulator />}
    </>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { profile, loading: authLoading } = useAuth()
  const isAuthRoute =
    pathname.startsWith("/login") || pathname.startsWith("/register")
  const isLandingRoute = pathname === "/"
  const roleSpace = getSpaceFromPath(pathname)

  if (isAuthRoute || isLandingRoute) {
    return <>{children}</>
  }

  // Homes /layouts d’espace : RoleShell déjà fourni par layout.tsx
  if (roleSpace) {
    return (
      <>
        {children}
        <RoleExtras space={roleSpace} />
      </>
    )
  }

  // Routes legacy : conserver le shell du rôle (Phase B → C)
  if (!authLoading && profile) {
    const space = shellSpaceForLegacy(profile.role, pathname)
    return (
      <>
        <RoleShell space={space}>{children}</RoleShell>
        <RoleExtras space={space} />
      </>
    )
  }

  // Fallback (chargement auth / hors profil) : navbar historique
  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--bg-app)]">
      <OfflineBanner />
      <Navbar />
      <motion.main
        key={pathname}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
        className="mx-auto w-full max-w-[var(--scr-content-width)] px-[var(--scr-page-padding-x)] py-[var(--scr-page-padding-y)] pb-20 lg:pb-6"
      >
        {children}
      </motion.main>
      <Chatbot />
      <StockSimulator />
    </div>
  )
}
