import { createClient } from "@supabase/supabase-js"
import { readFileSync, existsSync } from "node:fs"
import { resolve } from "node:path"
import ws from "ws"

function loadDotEnvLocal() {
  const envPath = resolve(process.cwd(), ".env.local")
  if (!existsSync(envPath)) return
  const raw = readFileSync(envPath, "utf8")
  for (const line of raw.split("\n")) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith("#")) continue
    const idx = trimmed.indexOf("=")
    if (idx <= 0) continue
    const key = trimmed.slice(0, idx).trim()
    const value = trimmed.slice(idx + 1).trim()
    if (!process.env[key]) {
      process.env[key] = value
    }
  }
}

loadDotEnvLocal()

if (!globalThis.WebSocket) {
  globalThis.WebSocket = ws
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !serviceRoleKey) {
  console.error(
    "Variables manquantes: NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY."
  )
  process.exit(1)
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const defaultPassword = process.env.DEMO_DEFAULT_PASSWORD ?? "DemoScr2026!"

/**
 * 3 personas × 3 interfaces (v7).
 * Comptes principaux clairs + alias .demo pour rétrocompatibilité.
 */
const demoUsers = [
  {
    email: "admin@scr.cm",
    fullName: "Admin SCR",
    role: "admin",
    warehouseId: null,
  },
  {
    email: "manager@scr.cm",
    fullName: "Manager SCR",
    role: "manager",
    warehouseId: 1,
  },
  {
    email: "ops@scr.cm",
    fullName: "Opérateur SCR",
    role: "operator",
    warehouseId: 2,
  },
  // Alias démo (mêmes rôles) — anciens scripts / playbooks
  {
    email: "admin.demo@scr.cm",
    fullName: "Admin Demo",
    role: "admin",
    warehouseId: null,
  },
  {
    email: "manager.demo@scr.cm",
    fullName: "Manager Demo",
    role: "manager",
    warehouseId: 1,
  },
  {
    email: "operator.demo@scr.cm",
    fullName: "Operator Demo",
    role: "operator",
    warehouseId: 2,
  },
]

async function ensureUser(user) {
  const { data: listed, error: listError } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  })

  if (listError) throw listError

  const existing = listed.users.find((u) => u.email === user.email)

  let userId = existing?.id
  if (!userId) {
    const { data: created, error: createError } =
      await supabase.auth.admin.createUser({
        email: user.email,
        password: defaultPassword,
        email_confirm: true,
        user_metadata: { full_name: user.fullName },
      })
    if (createError) throw createError
    userId = created.user?.id
  } else {
    const { error: updateError } = await supabase.auth.admin.updateUserById(
      userId,
      {
        password: defaultPassword,
        user_metadata: { full_name: user.fullName },
      }
    )
    if (updateError) throw updateError
  }

  if (!userId) {
    throw new Error(`Impossible de récupérer l'id utilisateur pour ${user.email}.`)
  }

  const { error: profileError } = await supabase.from("user_profiles").upsert({
    id: userId,
    email: user.email,
    full_name: user.fullName,
    role: user.role,
    warehouse_id: user.warehouseId,
  })

  if (profileError) throw profileError
}

async function main() {
  console.log("Seed personas SCR v7 — 3 rôles × 3 interfaces")
  console.log("")

  for (const user of demoUsers) {
    await ensureUser(user)
    const primary =
      user.email === "admin@scr.cm" ||
      user.email === "manager@scr.cm" ||
      user.email === "ops@scr.cm"
    console.log(
      `${primary ? "★" : "·"} ${user.email} → ${user.role} (${user.fullName})`
    )
  }

  console.log("")
  console.log("Comptes principaux (recommandés pour la démo) :")
  console.log("  admin@scr.cm     → /admin")
  console.log("  manager@scr.cm   → /manage")
  console.log("  ops@scr.cm       → /ops")
  console.log("")
  console.log(`Mot de passe commun : ${defaultPassword}`)
}

main().catch((error) => {
  console.error("Echec seed utilisateurs:", error.message ?? error)
  process.exit(1)
})
