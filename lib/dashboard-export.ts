import type { Alert, KPI, Product, StockMovement, Warehouse } from "@/types"

export interface DashboardExportInput {
  kpis: KPI
  warehouses: Warehouse[]
  products: Product[]
  alerts: Alert[]
  movements: StockMovement[]
  productNames: Map<number, string>
  warehouseNames: Map<number, string>
}

function escapeCsvCell(value: string | number): string {
  const s = String(value)
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}

function row(cells: (string | number)[]): string {
  return cells.map(escapeCsvCell).join(";")
}

export function buildDashboardCsv(input: DashboardExportInput): string {
  const { kpis, warehouses, products, alerts, movements, productNames, warehouseNames } =
    input
  const date = new Date().toLocaleString("fr-FR")
  const lines: string[] = [
    "Supply Chain Radar — Export dashboard",
    `Généré le;${date}`,
    "",
    "=== INDICATEURS ===",
    row(["Indicateur", "Valeur"]),
    row(["Entrepôts", kpis.totalWarehouses]),
    row(["Alertes critiques", kpis.criticalAlerts]),
    row(["Produits", kpis.totalProducts]),
    row(["Taux de remplissage (%)", kpis.fillRate]),
    "",
    "=== ENTREPÔTS ===",
    row(["Nom", "Localisation", "Statut", "Stock", "Capacité", "Taux (%)"]),
    ...warehouses.map((w) =>
      row([
        w.name,
        w.location,
        w.status,
        w.currentStock,
        w.capacity,
        w.capacity > 0
          ? Math.round((w.currentStock / w.capacity) * 100)
          : 0,
      ])
    ),
    "",
    "=== PRODUITS ===",
    row(["Produit", "Entrepôt", "Quantité", "Seuil", "Unité"]),
    ...products.map((p) =>
      row([
        p.name,
        warehouseNames.get(p.warehouseId) ?? `#${p.warehouseId}`,
        p.quantity,
        p.threshold,
        p.unit,
      ])
    ),
    "",
    "=== ALERTES ACTIVES ===",
    row(["Produit", "Entrepôt", "Urgence", "Message", "Date"]),
    ...alerts.map((a) =>
      row([
        productNames.get(a.productId) ?? `#${a.productId}`,
        warehouseNames.get(a.warehouseId) ?? `#${a.warehouseId}`,
        a.urgency,
        a.message,
        new Date(a.createdAt).toLocaleString("fr-FR"),
      ])
    ),
    "",
    "=== MOUVEMENTS RÉCENTS ===",
    row(["Produit", "Type", "Quantité", "Date"]),
    ...movements.map((m) =>
      row([
        m.productName ?? productNames.get(m.productId) ?? `#${m.productId}`,
        m.type === "in" ? "Entrée" : "Sortie",
        m.quantity,
        new Date(m.createdAt).toLocaleString("fr-FR"),
      ])
    ),
  ]
  return "\uFEFF" + lines.join("\n")
}

export function downloadDashboardCsv(
  input: DashboardExportInput,
  filename?: string
): void {
  const csv = buildDashboardCsv(input)
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const stamp = new Date().toISOString().slice(0, 10)
  const name = filename ?? `supply-chain-radar-dashboard-${stamp}.csv`
  const link = document.createElement("a")
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}
