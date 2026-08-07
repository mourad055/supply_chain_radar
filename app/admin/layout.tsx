"use client"

import { RoleShell } from "@/components/shell/role-shell"

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <RoleShell space="admin">{children}</RoleShell>
}
