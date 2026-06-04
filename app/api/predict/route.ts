import { NextResponse } from "next/server"
import { groqJSON } from "@/lib/groq"
import { USER_MSG, logError } from "@/lib/user-errors"
import type { PredictRequest, PredictResponse, ApiResult } from "@/types"

const VALID_URGENCIES: PredictResponse["urgence"][] = [
  "faible",
  "moyenne",
  "critique",
]

const PREDICT_SYSTEM =
  "Tu es un expert en logistique supply chain au Cameroun. " +
  "Analyse les données de stock et génère une recommandation précise."

function buildUserMessage(body: PredictRequest): string {
  const unit = body.unit ?? "unités"
  const ratio =
    body.threshold > 0
      ? Math.round((body.currentStock / body.threshold) * 100)
      : 0
  return `Produit: ${body.productName}
Entrepôt: ${body.warehouseName}
Stock actuel: ${body.currentStock} ${unit}
Seuil critique: ${body.threshold} ${unit}
Taux restant: ${ratio}%

Génère ce JSON exact:
{
  "analyse": "analyse en 1 phrase",
  "recommandation": "action concrète",
  "urgence": "faible" | "moyenne" | "critique",
  "quantiteRecommandee": nombre entier,
  "delaiEstime": "délai avant rupture"
}`
}

function normalize(
  raw: Partial<PredictResponse>,
  body: PredictRequest
): PredictResponse {
  const urgence =
    raw.urgence && VALID_URGENCIES.includes(raw.urgence)
      ? raw.urgence
      : "moyenne"

  return {
    analyse: raw.analyse ?? "Analyse indisponible.",
    recommandation: raw.recommandation ?? "Aucune recommandation générée.",
    urgence,
    quantiteRecommandee:
      typeof raw.quantiteRecommandee === "number"
        ? raw.quantiteRecommandee
        : Math.max(0, body.threshold - body.currentStock),
    delaiEstime: raw.delaiEstime ?? "Non estimé",
  }
}

export async function POST(
  request: Request
): Promise<NextResponse<ApiResult<PredictResponse>>> {
  let body: PredictRequest
  try {
    body = (await request.json()) as PredictRequest
  } catch {
    return NextResponse.json(
      { success: false, data: null, message: "Corps JSON invalide." },
      { status: 400 }
    )
  }

  if (
    !body.productName ||
    !body.warehouseName ||
    typeof body.currentStock !== "number" ||
    typeof body.threshold !== "number"
  ) {
    return NextResponse.json(
      { success: false, data: null, message: "Champs requis invalides." },
      { status: 400 }
    )
  }

  try {
    const raw = await groqJSON<Partial<PredictResponse>>(
      PREDICT_SYSTEM,
      buildUserMessage(body)
    )
    return NextResponse.json({
      success: true,
      data: normalize(raw, body),
      message: "Analyse générée avec succès.",
    })
  } catch (error) {
    logError("predict", error)
    return NextResponse.json(
      { success: false, data: null, message: USER_MSG.predict },
      { status: 500 }
    )
  }
}
