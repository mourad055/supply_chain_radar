import { NextResponse } from "next/server"
import { groqJSON } from "@/lib/groq"
import { createServerSupabase } from "@/lib/supabase-server"
import { USER_MSG, logError } from "@/lib/user-errors"
import type {
  AnalyzeWarehouseRequest,
  ApiResult,
  SmartAnalyzeResult,
} from "@/types"

interface SmartAnalyzeBody {
  warehouseIds: number[]
  period?: string
}

const COMPARE_SYSTEM =
  "Tu es un expert logistique. Compare plusieurs entrepôts et identifie " +
  "performances, risques et opportunités de rééquilibrage."

function buildWarehouseSummary(body: AnalyzeWarehouseRequest): string {
  const productLines = body.products
    .map(
      (p) =>
        `- ${p.name}: ${p.quantity} ${p.unit} (seuil ${p.threshold})`
    )
    .join("\n")
  return `Entrepôt: ${body.warehouseName} (${body.location}), remplissage ${body.fillRate}%.
Produits:
${productLines || "(aucun)"}`
}

export async function POST(
  request: Request
): Promise<NextResponse<ApiResult<SmartAnalyzeResult>>> {
  let body: SmartAnalyzeBody
  try {
    body = (await request.json()) as SmartAnalyzeBody
  } catch {
    return NextResponse.json(
      { success: false, data: null, message: "JSON invalide." },
      { status: 400 }
    )
  }

  if (!body.warehouseIds?.length) {
    return NextResponse.json(
      { success: false, data: null, message: "warehouseIds requis." },
      { status: 400 }
    )
  }

  try {
    const supabase = await createServerSupabase()
    const summaries: string[] = []

    for (const whId of body.warehouseIds) {
      const { data: wh } = await supabase
        .from("warehouses")
        .select("*")
        .eq("id", whId)
        .maybeSingle()

      if (!wh) continue

      const { data: products } = await supabase
        .from("products")
        .select("name, quantity, threshold, unit")
        .eq("warehouse_id", whId)

      const row = wh as {
        name: string
        location: string
        capacity: number
        current_stock: number
      }
      const fillRate =
        row.capacity > 0
          ? Math.round((row.current_stock / row.capacity) * 100)
          : 0

      summaries.push(
        buildWarehouseSummary({
          warehouseName: row.name,
          location: row.location,
          fillRate,
          products: (products ?? []).map(
            (p: {
              name: string
              quantity: number
              threshold: number
              unit: string
            }) => ({
              name: p.name,
              quantity: p.quantity,
              threshold: p.threshold,
              unit: p.unit,
            })
          ),
        })
      )
    }

    const userMessage = `Compare ces ${summaries.length} entrepôts logistiques et identifie :
1. Le plus performant et pourquoi
2. Le plus à risque et actions urgentes
3. Opportunités de rééquilibrage de stock

Données:
${summaries.join("\n\n")}

JSON attendu:
{
  "meilleurEntrepot": string,
  "entrepotARisque": string,
  "raisonRisque": string,
  "opportunites": string[],
  "scoreComparatif": { "nomEntrepot": number }
}`

    const raw = await groqJSON<Partial<SmartAnalyzeResult>>(
      COMPARE_SYSTEM,
      userMessage
    )

    const data: SmartAnalyzeResult = {
      meilleurEntrepot: raw.meilleurEntrepot ?? "—",
      entrepotARisque: raw.entrepotARisque ?? "—",
      raisonRisque: raw.raisonRisque ?? "—",
      opportunites: Array.isArray(raw.opportunites) ? raw.opportunites : [],
      scoreComparatif:
        raw.scoreComparatif && typeof raw.scoreComparatif === "object"
          ? raw.scoreComparatif
          : {},
    }

    return NextResponse.json({
      success: true,
      data,
      message: "Analyse comparative générée.",
    })
  } catch (error) {
    logError("smart-analyze", error)
    return NextResponse.json(
      { success: false, data: null, message: USER_MSG.compare },
      { status: 500 }
    )
  }
}
