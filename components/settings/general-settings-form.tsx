"use client"

import { useEffect } from "react"
import toast from "react-hot-toast"
import { Moon, RotateCcw, Sun } from "lucide-react"
import { useAppPreferences } from "@/lib/hooks/useAppPreferences"
import { useTheme } from "@/lib/hooks/useTheme"
import { cn } from "@/lib/utils"

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string
  description: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-border px-4 py-3 dark:border-border">
      <div>
        <p className="text-sm font-medium text-foreground">
          {label}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors",
          checked ? "bg-primary" : "bg-border dark:bg-muted"
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 left-0.5 size-5 rounded-full bg-card shadow transition-transform",
            checked && "translate-x-5"
          )}
        />
      </button>
    </label>
  )
}

export function GeneralSettingsForm() {
  const { preferences, updatePreferences, resetPreferences } =
    useAppPreferences()
  const { theme, setTheme, isDark } = useTheme()

  useEffect(() => {
    document.documentElement.dataset.reduceMotion = preferences.reduceMotion
      ? "true"
      : "false"
  }, [preferences.reduceMotion])

  function handleReset() {
    resetPreferences()
    setTheme("light")
    toast.success("Préférences réinitialisées.")
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl bg-card p-5 ring-1 ring-border dark:bg-card dark:ring-border">
        <h2 className="text-base font-semibold text-foreground">
          Apparence
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Thème de l&apos;interface (enregistré sur cet appareil).
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTheme("light")}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors",
              !isDark
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:bg-muted dark:border-border"
            )}
          >
            <Sun className="h-4 w-4" />
            Clair
          </button>
          <button
            type="button"
            onClick={() => setTheme("dark")}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors",
              isDark
                ? "border-primary bg-primary/15 text-primary"
                : "border-border text-muted-foreground hover:bg-muted dark:border-border"
            )}
          >
            <Moon className="h-4 w-4" />
            Sombre
          </button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Thème actuel : <strong>{theme === "dark" ? "sombre" : "clair"}</strong>
        </p>
      </section>

      <section className="rounded-xl bg-card p-5 ring-1 ring-border dark:bg-card dark:ring-border">
        <h2 className="text-base font-semibold text-foreground">
          Notifications & interface
        </h2>
        <div className="mt-4 space-y-3">
          <ToggleRow
            label="Toasts de notification"
            description="Afficher les alertes en pop-up (transferts, commandes auto…)."
            checked={preferences.notifyToasts}
            onChange={(v) => updatePreferences({ notifyToasts: v })}
          />
          <ToggleRow
            label="Réduire les animations"
            description="Interface plus sobre (accessibilité, performances)."
            checked={preferences.reduceMotion}
            onChange={(v) => updatePreferences({ reduceMotion: v })}
          />
          <ToggleRow
            label="Tableaux compacts"
            description="Moins d'espacement dans les listes et tableaux."
            checked={preferences.compactTables}
            onChange={(v) => updatePreferences({ compactTables: v })}
          />
          <ToggleRow
            label="Confirmer les actions critiques"
            description="Demander une validation avant commandes et transferts."
            checked={preferences.confirmActions}
            onChange={(v) => updatePreferences({ confirmActions: v })}
          />
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm text-muted-foreground hover:bg-muted dark:border-border dark:text-muted-foreground"
        >
          <RotateCcw className="h-4 w-4" />
          Réinitialiser les préférences
        </button>
      </div>
    </div>
  )
}
