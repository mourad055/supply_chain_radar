import { createServerSupabase } from "@/lib/supabase-server"
import { hasMinRole, isRole } from "@/lib/rbac"
import type { Role } from "@/types"

interface AuthSuccess {
  ok: true
  userId: string
  role: Role
}

interface AuthFailure {
  ok: false
  status: 401 | 403
  message: string
}

export type AuthCheck = AuthSuccess | AuthFailure

/** Vérifie la session serveur et le rôle minimum requis. */
export async function requireRole(minRole: Role = "admin"): Promise<AuthCheck> {
  const supabase = await createServerSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { ok: false, status: 401, message: "Authentification requise." }
  }

  const { data: profile, error } = await supabase
    .from("user_profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle()

  if (error || !profile || !isRole(profile.role)) {
    return { ok: false, status: 403, message: "Profil utilisateur introuvable." }
  }

  const role = profile.role
  if (!hasMinRole(role, minRole)) {
    return { ok: false, status: 403, message: "Droits insuffisants." }
  }

  return { ok: true, userId: user.id, role }
}
