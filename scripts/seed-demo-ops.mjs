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

const DEMO_TAG = "[DEMO_SEED_V1]"

function pick(arr, index) {
  return arr[index % arr.length]
}

async function main() {
  const { data: warehouses, error: whError } = await supabase
    .from("warehouses")
    .select("id, name")
    .order("id", { ascending: true })

  if (whError) throw whError
  if (!warehouses || warehouses.length < 2) {
    throw new Error("Au moins 2 entrepôts sont requis.")
  }

  const { data: products, error: prodError } = await supabase
    .from("products")
    .select("id, warehouse_id, name, threshold, quantity")
    .order("id", { ascending: true })

  if (prodError) throw prodError
  if (!products || products.length === 0) {
    throw new Error("Aucun produit trouvé pour seed de démo.")
  }

  const now = new Date()
  const iso = now.toISOString()

  // Nettoyage ciblé des entrées seed précédentes.
  await supabase.from("stock_movements").delete().ilike("note", `%${DEMO_TAG}%`)
  await supabase.from("alerts").delete().ilike("message", `%${DEMO_TAG}%`)
  await supabase.from("notifications").delete().ilike("title", `%${DEMO_TAG}%`)
  await supabase.from("agent_decisions").delete().ilike("action", `%${DEMO_TAG}%`)

  const alertRows = []
  for (let i = 0; i < Math.min(4, products.length); i += 1) {
    const p = products[i]
    const urgency = i === 0 ? "critique" : i === 1 ? "moyenne" : "faible"
    alertRows.push({
      product_id: p.id,
      warehouse_id: p.warehouse_id,
      message: `${DEMO_TAG} Stock ${urgency} sur ${p.name}`,
      urgency,
      resolved: false,
      created_at: new Date(now.getTime() - i * 36e5).toISOString(),
    })
  }

  const movementRows = []
  for (let i = 0; i < Math.min(8, products.length); i += 1) {
    const p = products[i]
    movementRows.push({
      product_id: p.id,
      type: i % 3 === 0 ? "in" : "out",
      quantity: Math.max(5, Math.floor((p.threshold || 20) / 2)),
      note: `${DEMO_TAG} Mouvement simulation`,
      created_at: new Date(now.getTime() - i * 18e5).toISOString(),
    })
  }

  const notificationRows = [
    {
      user_id: null,
      type: "stock_critical",
      title: `${DEMO_TAG} Alerte critique`,
      message: "Risque de rupture sous 48h sur un produit stratégique.",
      metadata: { source: "seed-demo", at: iso },
      read: false,
      created_at: iso,
    },
    {
      user_id: null,
      type: "agent_decision",
      title: `${DEMO_TAG} Agent IA`,
      message: "Suggestion de transfert interne détectée.",
      metadata: { source: "seed-demo", at: iso },
      read: false,
      created_at: iso,
    },
  ]

  const decisionRows = [
    {
      type: "rebalance_stock",
      product_id: pick(products, 0).id,
      warehouse_id: pick(warehouses, 1).id,
      reasoning: "Reequilibrage recommande entre entrepots.",
      confidence: 82,
      action: `${DEMO_TAG} Suggestion de transfert inter-entrepots`,
      executed: false,
      savings_xaf: 55000,
      created_at: iso,
    },
    {
      type: "auto_order",
      product_id: pick(products, 1).id,
      warehouse_id: pick(warehouses, 0).id,
      reasoning: "Commande preemptive pour eviter rupture.",
      confidence: 76,
      action: `${DEMO_TAG} Commande fournisseur preparee`,
      executed: true,
      savings_xaf: 0,
      created_at: new Date(now.getTime() - 45e5).toISOString(),
    },
  ]

  if (alertRows.length) {
    const { error } = await supabase.from("alerts").insert(alertRows)
    if (error) throw error
  }

  if (movementRows.length) {
    const { error } = await supabase.from("stock_movements").insert(movementRows)
    if (error) throw error
  }

  const { error: notifError } = await supabase
    .from("notifications")
    .insert(notificationRows)
  if (notifError) throw notifError

  const { error: decisionError } = await supabase
    .from("agent_decisions")
    .insert(decisionRows)
  if (decisionError) throw decisionError

  console.log("Seed operationnel termine.")
  console.log(`- alertes: ${alertRows.length}`)
  console.log(`- mouvements: ${movementRows.length}`)
  console.log(`- notifications: ${notificationRows.length}`)
  console.log(`- decisions agent: ${decisionRows.length}`)
}

main().catch((error) => {
  console.error("Echec seed operationnel:", error.message ?? error)
  process.exit(1)
})
