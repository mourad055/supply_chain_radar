import { NextResponse } from "next/server"
import { createServerSupabase } from "@/lib/supabase-server"
import { executeDecision } from "@/lib/smart-order-service"
import { requireRole } from "@/lib/auth-server"
import { USER_MSG, logError } from "@/lib/user-errors"
import type { ApiResult, ExecuteDecisionResult, SmartOrderDecision } from "@/types"

export async function POST(request: Request) {
  try {
    const auth = await requireRole("operator")
    if (!auth.ok) {
      return NextResponse.json(
        { success: false, data: null, message: auth.message } satisfies ApiResult<ExecuteDecisionResult>,
        { status: auth.status }
      )
    }

    const body = (await request.json()) as { decision?: SmartOrderDecision }
    const decision = body.decision

    if (!decision || decision.type === "none") {
      return NextResponse.json(
        {
          success: false,
          data: null,
          message: "Décision invalide.",
        } satisfies ApiResult<ExecuteDecisionResult>,
        { status: 400 }
      )
    }

    let userId: string | null = auth.userId
    const supabase = await createServerSupabase()
    const { data } = await supabase.auth.getUser()
    userId = data.user?.id ?? null

    const result = await executeDecision(decision, userId, supabase)

    return NextResponse.json({
      success: result.success,
      data: result,
      message: result.message,
    } satisfies ApiResult<ExecuteDecisionResult>)
  } catch (error) {
    logError("smart-order/execute", error)
    return NextResponse.json(
      {
        success: false,
        data: null,
        message: USER_MSG.generic,
      } satisfies ApiResult<ExecuteDecisionResult>,
      { status: 500 }
    )
  }
}
