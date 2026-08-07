import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { requireRole } from "@/lib/auth-server"
import { USER_MSG, logError } from "@/lib/user-errors"
import type { Role, ApiResult } from "@/types"

// Client admin avec service_role (server-only, jamais exposé au client).
function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key || key === "COLLE_ICI_TA_CLE_SERVICE_ROLE") {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY manquante dans .env.local (Project Settings → API → service_role)."
    )
  }
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
}

// POST /api/admin/users — créer un utilisateur
export async function POST(
  request: Request
): Promise<NextResponse<ApiResult<{ id: string; email: string }>>> {
  const auth = await requireRole("admin")
  if (!auth.ok) {
    return NextResponse.json(
      { success: false, data: null, message: auth.message },
      { status: auth.status }
    )
  }

  let body: { email: string; password: string; fullName?: string; role?: Role }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, data: null, message: "Corps JSON invalide." },
      { status: 400 }
    )
  }

  if (!body.email || !body.password) {
    return NextResponse.json(
      { success: false, data: null, message: "Email et mot de passe requis." },
      { status: 400 }
    )
  }

  try {
    const admin = getAdminClient()

    // Créer le compte Auth
    const { data: authData, error: authError } =
      await admin.auth.admin.createUser({
        email: body.email,
        password: body.password,
        email_confirm: true, // confirme directement, pas besoin d'email
        user_metadata: { full_name: body.fullName ?? "" },
      })

    if (authError) throw new Error(authError.message)
    if (!authData.user) throw new Error("Utilisateur non créé.")

    // Créer / mettre à jour le profil applicatif
    const { error: profileError } = await admin
      .from("user_profiles")
      .upsert({
        id: authData.user.id,
        email: body.email,
        full_name: body.fullName ?? "",
        role: body.role ?? "operator",
      })

    if (profileError) throw new Error(profileError.message)

    return NextResponse.json({
      success: true,
      data: { id: authData.user.id, email: body.email },
      message: "Utilisateur créé avec succès.",
    })
  } catch (error) {
    logError("POST /api/admin/users", error)
    return NextResponse.json(
      { success: false, data: null, message: USER_MSG.create },
      { status: 500 }
    )
  }
}

// DELETE /api/admin/users — supprimer un utilisateur
export async function DELETE(
  request: Request
): Promise<NextResponse<ApiResult<null>>> {
  const auth = await requireRole("admin")
  if (!auth.ok) {
    return NextResponse.json(
      { success: false, data: null, message: auth.message },
      { status: auth.status }
    )
  }

  let body: { userId: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, data: null, message: "Corps JSON invalide." },
      { status: 400 }
    )
  }

  if (!body.userId) {
    return NextResponse.json(
      { success: false, data: null, message: "userId requis." },
      { status: 400 }
    )
  }

  try {
    const admin = getAdminClient()

    // Supprimer de auth.users (cascade → user_profiles via ON DELETE CASCADE)
    const { error } = await admin.auth.admin.deleteUser(body.userId)
    if (error) throw new Error(error.message)

    return NextResponse.json({
      success: true,
      data: null,
      message: "Utilisateur supprimé.",
    })
  } catch (error) {
    logError("DELETE /api/admin/users", error)
    return NextResponse.json(
      { success: false, data: null, message: USER_MSG.delete },
      { status: 500 }
    )
  }
}
