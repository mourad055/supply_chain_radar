"use client"

import { RoleShell } from "@/components/shell/role-shell"

export default function ManageLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <RoleShell space="manage">{children}</RoleShell>
}
