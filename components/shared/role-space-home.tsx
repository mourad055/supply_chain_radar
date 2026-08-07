"use client"

import Link from "next/link"
import { ArrowRight } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import {
  ROLE_LABEL,
  ROLE_MISSION,
} from "@/lib/rbac"
import type { Role } from "@/types"
import { cn } from "@/lib/utils"

export interface RoleSpaceLink {
  href: string
  label: string
  description: string
  icon: LucideIcon
}

interface RoleSpaceHomeProps {
  role: Role
  title: string
  links: RoleSpaceLink[]
  accentClass?: string
}

/** Stub home d’espace (Phase A) — shells complets en Phase B. */
export function RoleSpaceHome({
  role,
  title,
  links,
  accentClass = "bg-primary/10 text-primary",
}: RoleSpaceHomeProps) {
  return (
    <div className="scr-page max-w-3xl">
      <div className="flex flex-wrap items-center gap-3">
        <span
          className={cn(
            "inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide",
            accentClass
          )}
        >
          {ROLE_LABEL[role]}
        </span>
        <p className="text-sm text-muted-foreground">{ROLE_MISSION[role]}</p>
      </div>

      <div>
        <h1 className="text-2xl font-bold text-foreground">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Espace dédié — navigation complète et shell rôle arriveront en Phase
          B. En attendant, accédez aux écrans autorisés ci-dessous.
        </p>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2">
        {links.map((link) => {
          const Icon = link.icon
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                className="group flex h-full flex-col rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-primary/5"
              >
                <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Icon className="h-4 w-4 text-primary" />
                  {link.label}
                  <ArrowRight className="ml-auto h-4 w-4 opacity-0 transition-opacity group-hover:opacity-100" />
                </span>
                <span className="mt-2 text-xs text-muted-foreground">
                  {link.description}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
