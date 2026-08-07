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
    <div className="relative min-h-screen overflow-hidden bg-background">
      {/* Atmosphère discrète — grille + touche violet */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.4]"
        style={{
          backgroundImage:
            "linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage:
            "radial-gradient(ellipse 70% 50% at 50% 0%, black, transparent)",
        }}
      />
      <div className="pointer-events-none absolute -right-20 top-32 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />

      <header className="relative z-10 mx-auto flex max-w-[var(--scr-content-width)] flex-wrap items-center justify-between gap-3 px-[var(--scr-page-padding-x)] py-5 sm:py-6">
        <Link href="/" className="min-w-0 shrink">
          <ScrLogo size={40} showWordmark className="max-w-[min(100%,14rem)]" />
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          <Link href="/register" className="scr-btn scr-btn--ghost px-3 sm:px-4">
            Créer un compte
          </Link>
          <Link href="/login" className="scr-btn scr-btn--primary px-3 sm:px-4">
            <LogIn className="h-4 w-4" />
            Connexion
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-[var(--scr-content-width)] px-[var(--scr-page-padding-x)] pb-16">
        <motion.section
          {...fadeUp}
          transition={{ duration: 0.5 }}
          className="mt-10 grid gap-12 lg:grid-cols-2 lg:items-center"
        >
          <div>
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="mb-6 inline-flex items-center gap-2 rounded-md bg-primary/10 px-3 py-1 text-xs font-medium text-primary ring-1 ring-primary/20"
            >
              <Activity className="h-3.5 w-3.5" />
              Supervision logistique
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="mb-6"
            >
              <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
                Supply Chain
                <span className="mt-1 block text-primary">Radar</span>
              </h1>
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.25 }}
              className="max-w-lg text-base leading-relaxed text-muted-foreground"
            >
              Anticipez les ruptures, pilotez vos entrepôts et décidez plus vite.
              Trois espaces métier — ops, pilotage, admin — une seule source de
              vérité.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 }}
              className="mt-8 flex flex-wrap gap-3"
            >
              <Link href="/login" className="scr-btn scr-btn--primary px-6">
                Se connecter
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/register" className="scr-btn scr-btn--ghost px-6">
                Compte opérateur
              </Link>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="relative overflow-hidden rounded-xl border border-border bg-foreground p-8 text-background shadow-[var(--shadow-card-hover)]"
          >
            <div
              className="absolute inset-0 opacity-[0.12]"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 2px 2px, white 1px, transparent 0)",
                backgroundSize: "24px 24px",
              }}
            />
            <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-primary/40 blur-3xl" />
            <div className="relative flex flex-col items-center gap-6 py-6">
              <ScrLogo size={96} />
              <div className="text-center">
                <p className="text-sm font-semibold">Blanc · Noir · Violet</p>
                <p className="mt-2 text-sm text-zinc-400">
                  4 entrepôts · Alertes temps réel · IA
                </p>
              </div>
              <ul className="w-full space-y-2 text-sm text-zinc-300">
                <li className="border-l-2 border-primary pl-3">/ops — exécution</li>
                <li className="border-l-2 border-zinc-600 pl-3">
                  /manage — pilotage
                </li>
                <li className="border-l-2 border-zinc-600 pl-3">
                  /admin — gouvernance
                </li>
              </ul>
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
                className="scr-panel p-5"
              >
                <span className="mb-3 inline-flex rounded-lg bg-primary/10 p-2 text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="font-semibold text-foreground">{f.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
              </motion.div>
            )
          })}
        </motion.section>
      </main>

      <footer className="relative z-10 border-t border-border py-6 text-center text-xs text-muted-foreground">
        Supply Chain Radar · GISL · {new Date().getFullYear()}
      </footer>
    </div>
  )
}
