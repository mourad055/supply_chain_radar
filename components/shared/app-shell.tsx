"use client"

import { usePathname } from "next/navigation"
import { motion } from "framer-motion"
import { Navbar } from "@/components/shared/navbar"
import { Chatbot } from "@/components/chat/chatbot"
import { StockSimulator } from "@/components/demo/stock-simulator"
import { getCacheTimestamp, useOnlineStatus } from "@/lib/offline-cache"

function OfflineBanner() {
  const online = useOnlineStatus()
  const ts = getCacheTimestamp("predictions_v4")

  if (online) return null

  const label = ts
    ? new Date(ts).toLocaleString("fr-FR")
    : "cache local"

  return (
    <div className="bg-amber-500 py-2 text-center text-sm text-white">
      ⚠️ Mode hors-ligne — Données du {label}
    </div>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isAuthRoute = pathname.startsWith("/login")
  const isLandingRoute = pathname === "/"
  const isRadarRoute = pathname.startsWith("/radar")

  if (isAuthRoute || isLandingRoute) {
    return <>{children}</>
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--bg-app)]">
      <OfflineBanner />
      <Navbar />
      {isRadarRoute ? (
        <main className="mx-auto w-full max-w-none px-0 py-0">{children}</main>
      ) : (
        <motion.main
          key={pathname}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
          className="mx-auto w-full max-w-[1440px] px-3 py-4 pb-20 sm:px-4 sm:py-5 sm:pb-24 lg:px-6 lg:py-6 lg:pb-6"
        >
          {children}
        </motion.main>
      )}
      <Chatbot />
      <StockSimulator />
    </div>
  )
}
