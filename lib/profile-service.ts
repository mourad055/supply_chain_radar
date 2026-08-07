import { supabase } from "@/lib/supabase"
import { getUserProfile } from "@/lib/auth"
import { invalidateCache } from "@/lib/cache"
import { USER_MSG, logError } from "@/lib/user-errors"
import type { ApiResult, UserProfile } from "@/types"

export interface UpdateProfileInput {
  fullName: string
}

export async function updateOwnProfile(
  userId: string,
  input: UpdateProfileInput
): Promise<ApiResult<UserProfile>> {
  const fullName = input.fullName.trim()
  if (!fullName) {
    return { success: false, data: null, message: "Le nom est obligatoire." }
  }

  try {
    const { error } = await supabase
      .from("user_profiles")
      .update({ full_name: fullName })
      .eq("id", userId)

    if (error) throw error

    await supabase.auth.updateUser({
      data: { full_name: fullName },
    })

    invalidateCache("users")

    const { data: profile } = await getUserProfile(userId)
    return {
      success: true,
      data: profile,
      message: "Profil mis à jour.",
    }
  } catch (error) {
    logError("updateOwnProfile", error)
    return { success: false, data: null, message: USER_MSG.save }
  }
}

export async function changePassword(
  newPassword: string
): Promise<ApiResult<null>> {
  if (newPassword.length < 6) {
    return {
      success: false,
      data: null,
      message: "Le mot de passe doit contenir au moins 6 caractères.",
    }
  }

  try {
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    })
    if (error) throw error
    return {
      success: true,
      data: null,
      message: "Mot de passe mis à jour.",
    }
  } catch (error) {
    logError("changePassword", error)
    return {
      success: false,
      data: null,
      message: "Impossible de changer le mot de passe.",
    }
  }
}
