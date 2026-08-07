import { supabase } from "@/lib/supabase"
import type { UserProfile, Role } from "@/types"

interface UserProfileRow {
  id: string
  email: string
  full_name: string | null
  role: Role
  warehouse_id: number | null
  created_at: string
}

function mapProfile(row: UserProfileRow): UserProfile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name ?? "",
    role: row.role,
    warehouseId: row.warehouse_id,
    createdAt: row.created_at,
  }
}

export async function signIn(email: string, password: string) {
  return supabase.auth.signInWithPassword({ email, password })
}

export async function signUp(
  email: string,
  password: string,
  fullName: string
) {
  const result = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  })

  // Filet de sécurité si le trigger SQL n'a pas créé le profil.
  const user = result.data.user
  if (!result.error && user) {
    const { error: profileError } = await supabase.from("user_profiles").upsert(
      {
        id: user.id,
        email: user.email ?? email,
        full_name: fullName,
        role: "operator",
      },
      { onConflict: "id" }
    )
    if (profileError) {
      console.warn("[signUp] Profil non upserté:", profileError.message)
    }
  }

  return result
}

export async function signOut() {
  return supabase.auth.signOut()
}

export async function getSession() {
  return supabase.auth.getSession()
}

export async function getUser() {
  return supabase.auth.getUser()
}

// Récupère le profil applicatif d'un utilisateur dans user_profiles.
export async function getUserProfile(
  userId: string
): Promise<{ data: UserProfile | null; error: Error | null }> {
  try {
    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle()

    // Log détaillé pour diagnostiquer les problèmes de RLS
    if (error) {
      console.error("[getUserProfile] Supabase error:", JSON.stringify(error))
      throw error
    }
    if (!data) {
      console.warn("[getUserProfile] Aucun profil trouvé pour userId:", userId,
        "— Vérifie la table user_profiles et les policies RLS.")
    } else {
      console.log("[getUserProfile] Profil chargé:", { role: (data as UserProfileRow).role })
    }

    return {
      data: data ? mapProfile(data as UserProfileRow) : null,
      error: null,
    }
  } catch (error) {
    console.error("[getUserProfile] Exception:", error)
    return {
      data: null,
      error: error instanceof Error ? error : new Error("Erreur profil."),
    }
  }
}
