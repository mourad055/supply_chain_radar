"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import {
  Activity,
  Loader2,
  LogIn,
  Shield,
  Sparkles,
  TrendingUp,
} from "lucide-react"
import toast from "react-hot-toast"
import { ScrLogo } from "@/components/shared/scr-logo"
import { useAuth } from "@/lib/hooks/useAuth"

const fieldVariants = {
  hidden: { opacity: 0, y: 12 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.15 + i * 0.08, duration: 0.35 },
  }),
}

export default function LoginPage() {
  const router = useRouter()
  const { signIn } = useAuth()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const { error: signInError } = await signIn(email, password)

    if (signInError) {
      setError(signInError)
      setLoading(false)
      return
    }

    toast.success("Connexion réussie")
    router.push("/dashboard")
    router.refresh()
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-gray-100 dark:bg-gray-900 dark:ring-gray-800 md:grid md:grid-cols-2"
    >
      {/* Panneau brand — style hero dashboard */}
      <motion.div
        initial={{ opacity: 0, x: -24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-emerald-700 via-emerald-600 to-teal-600 p-8 md:flex"
      >
        <div
          className="absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              "radial-gradient(circle at 2px 2px, white 1px, transparent 0)",
            backgroundSize: "20px 20px",
          }}
        />

        <div className="relative">
          <Link href="/" className="inline-flex">
            <ScrLogo size={52} />
          </Link>
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-emerald-800/40 px-3 py-1 text-xs font-medium text-emerald-50"
          >
            <Activity className="h-3 w-3" />
            Supervision en temps réel
          </motion.span>
          <h2 className="mt-4 text-2xl font-bold leading-tight text-white">
            Pilotez votre chaîne logistique
          </h2>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-emerald-50/90">
            Entrepôts, alertes, prévisions IA et radar 3D — une seule plateforme
            pour le Cameroun.
          </p>
        </div>

        <div className="relative space-y-3">
          {[
            { icon: TrendingUp, label: "KPIs & rapports exécutifs" },
            { icon: Sparkles, label: "Modules intelligence intégrés" },
            { icon: Shield, label: "Accès sécurisé par rôle" },
          ].map((item, i) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 + i * 0.1 }}
              className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 backdrop-blur-sm"
            >
              <item.icon className="h-5 w-5 shrink-0 text-emerald-100" />
              <span className="text-sm text-white">{item.label}</span>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Formulaire */}
      <div className="flex flex-col justify-center p-6 sm:p-8 md:p-10">
        <motion.div
          custom={0}
          variants={fieldVariants}
          initial="hidden"
          animate="show"
          className="mb-8 flex flex-col items-center gap-3 md:items-start"
        >
          <div className="md:hidden">
            <Link href="/">
              <ScrLogo size={48} showWordmark />
            </Link>
          </div>
          <div className="hidden md:block">
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">
              Connexion
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Accédez à votre tableau de bord
            </p>
          </div>
          <p className="text-center text-sm text-gray-500 md:hidden dark:text-gray-400">
            Connectez-vous pour continuer
          </p>
        </motion.div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <motion.div custom={1} variants={fieldVariants} initial="hidden" animate="show">
            <label
              htmlFor="email"
              className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vous@entreprise.cm"
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none transition-all placeholder:text-gray-400 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:focus:border-emerald-500"
            />
          </motion.div>

          <motion.div custom={2} variants={fieldVariants} initial="hidden" animate="show">
            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Mot de passe
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none transition-all placeholder:text-gray-400 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:focus:border-emerald-500"
            />
          </motion.div>

          {error ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
            >
              {error}
            </motion.div>
          ) : null}

          <motion.button
            custom={3}
            variants={fieldVariants}
            initial="hidden"
            animate="show"
            type="submit"
            disabled={loading}
            whileHover={{ scale: loading ? 1 : 1.01 }}
            whileTap={{ scale: 0.98 }}
            className="mt-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-md transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogIn className="h-4 w-4" />
            )}
            {loading ? "Connexion en cours…" : "Se connecter"}
          </motion.button>

          <motion.div custom={4} variants={fieldVariants} initial="hidden" animate="show">
            <button
              type="button"
              onClick={() =>
                toast("Contactez un administrateur pour réinitialiser votre mot de passe.")
              }
              className="w-full text-center text-sm text-gray-500 transition-colors hover:text-emerald-600 dark:text-gray-400 dark:hover:text-emerald-400"
            >
              Mot de passe oublié ?
            </button>
            <p className="mt-4 text-center text-xs text-gray-400">
              <Link href="/" className="font-medium text-emerald-600 hover:underline dark:text-emerald-400">
                ← Retour à l&apos;accueil
              </Link>
            </p>
          </motion.div>
        </form>
      </div>
    </motion.div>
  )
}
