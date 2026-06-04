import { USER_MSG } from "@/lib/user-errors"
import type {
  ApiResult,
  ExecuteDecisionResult,
  SmartOrderDecision,
} from "@/types"

export async function fetchSmartDecision(
  productId: number,
  warehouseId: number
): Promise<SmartOrderDecision | null> {
  const res = await fetch("/api/smart-order/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ productId, warehouseId }),
  })
  const json = (await res.json()) as ApiResult<SmartOrderDecision>
  if (!json.success || !json.data) return null
  return json.data
}

export async function fetchExecuteDecision(
  decision: SmartOrderDecision
): Promise<ExecuteDecisionResult> {
  const res = await fetch("/api/smart-order/execute", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ decision }),
  })
  const json = (await res.json()) as ApiResult<ExecuteDecisionResult>
  if (json.success && json.data) return json.data
  return {
    success: false,
    type: decision.type,
    message: json.message || USER_MSG.generic,
  }
}
