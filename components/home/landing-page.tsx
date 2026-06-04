"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import {
  Activity,
  ArrowRight,
  Bot,
  LogIn,
  Radar,
  Warehouse,
} from "lucide-react"
import { ScrLogo } from "@/components/shared/scr-logo"

const FEATURES = [
  {
    icon: Warehouse,
    title: "Réseau multi-entrepôts",
    desc: "Stocks, seuils et mouvements centralisés au Cameroun.",
  },
  {
    icon: Bot,
    title: "IA opérationnelle",
    desc: "Prévisions, chat RADAR et rapports exécutifs en temps réel.",
  },
  {
    icon: Radar,
    title: "Radar 3D & carte",
    desc: "Vue immersive synchronisée de vos sites logistiques.",
  },
] as const

const fadeUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
}

export function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[var(--bg-app)]">
      <div className="pointer-events-none absolute -left-32 top-20 h-72 w-72 rounded-full bg-emerald-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-20 h-80 w-80 rounded-full bg-cyan-400/15 blur-3xl" />

      <header className="relative z-10 mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 sm:gap-4 sm:px-6 sm:py-6">
        <Link href="/" className="min-w-0 shrink">
          <ScrLogo size={40} showWordmark className="max-w-[min(100%,14rem)]" />
        </Link>
        <Link
          href="/login"
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 sm:px-4"
        >
          <LogIn className="h-4 w-4" />
          Connexion
        </Link>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <motion.section
          {...fadeUp}
          transition={{ duration: 0.5 }}
          className="mt-8 grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-12"
        >
          <div>
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="mb-6 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-600/20 dark:bg-emerald-950/50 dark:text-emerald-300"
            >
              <Activity className="h-3.5 w-3.5" />
              Plateforme de supervision logistique
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="mb-6 flex items-center gap-4"
            >
              <ScrLogo size={72} />
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-4xl">
                  Supply Chain
                  <span className="block text-emerald-600 dark:text-emerald-400">
                    Radar
                  </span>
                </h1>
              </div>
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.25 }}
              className="max-w-lg text-base leading-relaxed text-gray-600 dark:text-gray-400"
            >
              Anticipez les ruptures, pilotez vos entrepôts et décidez plus
              vite grâce à une interface moderne et des modules d&apos;intelligence
              intégrés.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 }}
              className="mt-8 flex flex-wrap gap-3"
            >
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-md transition-all hover:bg-emerald-700 hover:shadow-lg"
              >
                Se connecter
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-6 py-3 text-sm font-semibold text-gray-800 shadow-sm transition-colors hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:hover:bg-gray-800"
              >
                Voir le dashboard
              </Link>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-700 via-emerald-600 to-teal-600 p-8 shadow-xl ring-1 ring-emerald-500/30"
          >
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 2px 2px, white 1px, transparent 0)",
                backgroundSize: "24px 24px",
              }}
            />
            <div className="relative flex flex-col items-center gap-6 py-4">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{
                  duration: 24,
                  repeat: Infinity,
                  ease: "linear",
                }}
                className="opacity-40"
              >
                <svg viewBox="0 0 200 200" className="h-48 w-48">
                  <circle
                    cx="100"
                    cy="100"
                    r="70"
                    fill="none"
                    stroke="white"
                    strokeWidth="1"
                  />
                  <circle
                    cx="100"
                    cy="100"
                    r="45"
                    fill="none"
                    stroke="white"
                    strokeWidth="1"
                  />
                  <path
                    d="M100 100 L100 30 A70 70 0 0 1 165 65 Z"
                    fill="white"
                    fillOpacity="0.25"
                  />
                </svg>
              </motion.div>
              <ScrLogo size={88} className="relative -mt-32" />
              <p className="text-center text-sm text-emerald-50">
                4 entrepôts · Alertes temps réel · IA Groq
              </p>
            </div>
          </motion.div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 0.5 }}
          className="mt-16 grid gap-4 sm:grid-cols-3"
        >
          {FEATURES.map((f, i) => {
            const Icon = f.icon
            return (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 + i * 0.1 }}
                whileHover={{ y: -4 }}
                className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-100 transition-shadow hover:shadow-md dark:bg-gray-900 dark:ring-gray-800"
              >
                <span className="mb-3 inline-flex rounded-lg bg-emerald-50 p-2 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="font-semibold text-gray-900 dark:text-white">
                  {f.title}
                </h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {f.desc}
                </p>
              </motion.div>
            )
          })}
        </motion.section>
      </main>

      <footer className="relative z-10 border-t border-gray-100 py-6 text-center text-xs text-gray-500 dark:border-gray-800">
        Supply Chain Radar · GISL · {new Date().getFullYear()}
      </footer>
    </div>
  )
}
