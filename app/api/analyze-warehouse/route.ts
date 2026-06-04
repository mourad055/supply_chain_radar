import { NextResponse } from "next/server"
import { groqJSON } from "@/lib/groq"
import { USER_MSG, logError } from "@/lib/user-errors"
import type {
  AnalyzeWarehouseRequest,
  WarehouseAnalysisResponse,
  ApiResult,
} from "@/types"

const VALID_STATES: WarehouseAnalysisResponse["etatGeneral"][] = [
  "bon",
  "moyen",
  "critique",
]

const WAREHOUSE_SYSTEM =
  "Tu es un expert logistique. Analyse cet entrepôt et donne des " +
  "recommandations concrètes."

function buildUserMessage(body: AnalyzeWarehouseRequest): string {
  const productLines = body.products
    .map(
      (p) =>
        `- ${p.name}: stock ${p.quantity} ${p.unit} (seuil ${p.threshold} ${p.unit})`
    )
    .join("\n")

  return `Entrepôt: ${body.warehouseName} à ${body.location}
Taux de remplissage: ${body.fillRate}%
Produits:
${productLines || "(aucun produit)"}

JSON attendu:
{
  "etatGeneral": "bon" | "moyen" | "critique",
  "resume": "2 phrases max",
  "pointsCritiques": ["point1", "point2"],
  "recommandations": ["action1", "action2"]
}`
}

function normalize(
  raw: Partial<WarehouseAnalysisResponse>
): WarehouseAnalysisResponse {
  return {
    etatGeneral:
      raw.etatGeneral && VALID_STATES.includes(raw.etatGeneral)
        ? raw.etatGeneral
        : "moyen",
    resume: raw.resume ?? "Analyse indisponible.",
    pointsCritiques: Array.isArray(raw.pointsCritiques)
      ? raw.pointsCritiques
      : [],
    recommandations: Array.isArray(raw.recommandations)
      ? raw.recommandations
      : [],
  }
}

export async function POST(
  request: Request
): Promise<NextResponse<ApiResult<WarehouseAnalysisResponse>>> {
  let body: AnalyzeWarehouseRequest
  try {
    body = (await request.json()) as AnalyzeWarehouseRequest
  } catch {
    return NextResponse.json(
      { success: false, data: null, message: "Corps JSON invalide." },
      { status: 400 }
    )
  }

  if (!body.warehouseName || !Array.isArray(body.products)) {
    return NextResponse.json(
      { success: false, data: null, message: "Champs requis invalides." },
      { status: 400 }
    )
  }

  try {
    const raw = await groqJSON<Partial<WarehouseAnalysisResponse>>(
      WAREHOUSE_SYSTEM,
      buildUserMessage(body)
    )
    return NextResponse.json({
      success: true,
      data: normalize(raw),
      message: "Analyse de l'entrepôt générée.",
    })
  } catch (error) {
    logError("analyze-warehouse", error)
    return NextResponse.json(
      { success: false, data: null, message: USER_MSG.ai },
      { status: 500 }
    )
  }
}
