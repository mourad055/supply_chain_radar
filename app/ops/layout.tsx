"use client"

import { RoleShell } from "@/components/shell/role-shell"

export default function OpsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <RoleShell space="ops">{children}</RoleShell>
}
