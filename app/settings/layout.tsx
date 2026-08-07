import { SettingsNav } from "@/components/settings/settings-nav"

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="scr-page mx-auto max-w-3xl">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">
          Paramètres
        </p>
        <h1 className="mt-1 text-xl font-bold text-foreground sm:text-2xl">
          Préférences
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Apparence, notifications et compte.
        </p>
      </div>
      <SettingsNav />
      {children}
    </div>
  )
}
