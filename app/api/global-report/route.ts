import { NextResponse } from "next/server"
import { groqJSON } from "@/lib/groq"
import { USER_MSG, logError } from "@/lib/user-errors"
import type {
  GlobalReportRequest,
  GlobalReportResponse,
  ApiResult,
} from "@/types"

const VALID_STATUS: GlobalReportResponse["statut"][] = [
  "optimal",
  "satisfaisant",
  "préoccupant",
  "critique",
]

const VALID_TREND: GlobalReportResponse["tendance"][] = [
  "hausse",
  "stable",
  "baisse",
]

const REPORT_SYSTEM =
  "Tu es un directeur logistique senior. Génère un rapport exécutif concis."

function buildUserMessage(body: GlobalReportRequest): string {
  return `KPIs: ${JSON.stringify(body.kpis)}
Entrepôts: ${JSON.stringify(body.warehouses)}
Alertes actives: ${JSON.stringify(body.alerts)}

JSON attendu:
{
  "scoreGlobal": nombre 0-100,
  "statut": "optimal" | "satisfaisant" | "préoccupant" | "critique",
  "resume": "3 phrases max",
  "priorites": ["action1", "action2", "action3"],
  "tendance": "hausse" | "stable" | "baisse"
}`
}

function normalize(
  raw: Partial<GlobalReportResponse>
): GlobalReportResponse {
  const score =
    typeof raw.scoreGlobal === "number"
      ? Math.min(100, Math.max(0, Math.round(raw.scoreGlobal)))
      : 0

  return {
    scoreGlobal: score,
    statut:
      raw.statut && VALID_STATUS.includes(raw.statut)
        ? raw.statut
        : "satisfaisant",
    resume: raw.resume ?? "Rapport indisponible.",
    priorites: Array.isArray(raw.priorites) ? raw.priorites.slice(0, 3) : [],
    tendance:
      raw.tendance && VALID_TREND.includes(raw.tendance)
        ? raw.tendance
        : "stable",
  }
}

export async function POST(
  request: Request
): Promise<NextResponse<ApiResult<GlobalReportResponse>>> {
  let body: GlobalReportRequest
  try {
    body = (await request.json()) as GlobalReportRequest
  } catch {
    return NextResponse.json(
      { success: false, data: null, message: "Corps JSON invalide." },
      { status: 400 }
    )
  }

  if (
    !Array.isArray(body.warehouses) ||
    !Array.isArray(body.alerts) ||
    !body.kpis
  ) {
    return NextResponse.json(
      { success: false, data: null, message: "Champs requis invalides." },
      { status: 400 }
    )
  }

  try {
    const raw = await groqJSON<Partial<GlobalReportResponse>>(
      REPORT_SYSTEM,
      buildUserMessage(body)
    )
    return NextResponse.json({
      success: true,
      data: normalize(raw),
      message: "Rapport global généré.",
    })
  } catch (error) {
    logError("global-report", error)
    return NextResponse.json(
      { success: false, data: null, message: USER_MSG.report },
      { status: 500 }
    )
  }
}
