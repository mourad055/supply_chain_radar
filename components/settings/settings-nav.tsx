"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Settings, User } from "lucide-react"
import { cn } from "@/lib/utils"

const TABS = [
  { href: "/settings", label: "Général", icon: Settings, exact: true },
  { href: "/settings/account", label: "Mon compte", icon: User, exact: false },
] as const

export function SettingsNav() {
  const pathname = usePathname()

  return (
    <nav className="flex flex-wrap gap-2 border-b border-border pb-3 dark:border-border">
      {TABS.map((tab) => {
        const Icon = tab.icon
        const active = tab.exact
          ? pathname === tab.href
          : pathname.startsWith(tab.href)
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted dark:hover:bg-muted"
            )}
          >
            <Icon className="h-4 w-4" />
            {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}
