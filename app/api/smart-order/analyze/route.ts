import { NextResponse } from "next/server"
import { groqChat, GROQ_MODEL_FAST } from "@/lib/groq"
import {
  analyzeAndDecide,
  type GroqSmartChoice,
  TRANSFER_TRANSPORT_COST_XAF,
} from "@/lib/smart-order-service"
import { calculateOrderCost } from "@/lib/dapi-service"
import {
  getMovementsByProduct,
  getProductById,
  getProducts,
  getWarehouses,
} from "@/lib/queries"
import {
  analyzeProduct,
  calculateReorderQuantity,
  toPredictMovement,
} from "@/lib/predict-service"
import { getSuppliers } from "@/lib/supplier-service"
import { requireRole } from "@/lib/auth-server"
import { USER_MSG, logError } from "@/lib/user-errors"
import type { ApiResult, SmartOrderDecision } from "@/types"

export async function POST(request: Request) {
  try {
    const auth = await requireRole("operator")
    if (!auth.ok) {
      return NextResponse.json(
        { success: false, data: null, message: auth.message } satisfies ApiResult<SmartOrderDecision>,
        { status: auth.status }
      )
    }

    const body = (await request.json()) as {
      productId?: number
      warehouseId?: number
    }

    const productId = Number(body.productId)
    const warehouseId = Number(body.warehouseId)

    if (!productId || !warehouseId) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          message: "productId et warehouseId requis.",
        } satisfies ApiResult<SmartOrderDecision>,
        { status: 400 }
      )
    }

    const draft = await analyzeAndDecide(productId, warehouseId)

    if (draft.type === "none") {
      return NextResponse.json({
        success: true,
        data: draft,
        message: "Analyse terminée.",
      } satisfies ApiResult<SmartOrderDecision>)
    }

    let groqChoice: GroqSmartChoice | null = null

    try {
      const product = await getProductById(productId)
      const warehouses = await getWarehouses()
      const warehouse = warehouses.find((w) => w.id === warehouseId)
      const suppliers = await getSuppliers()
      const bestSupplier = suppliers[0]

      if (product && warehouse && bestSupplier) {
        const movements = await getMovementsByProduct(productId, 200)
        const pred = analyzeProduct(
          {
            id: product.id,
            name: product.name,
            quantity: product.quantity,
            threshold: product.threshold,
            unit: product.unit,
            movements: movements.map(toPredictMovement),
          },
          warehouse.name,
          warehouse.capacity
        )
        const qty = calculateReorderQuantity(
          pred.dailyConsumption,
          product.threshold,
          product.quantity
        )
        const supplierCost = await calculateOrderCost(productId, qty)

        const allProducts = await getProducts()
        const donor = allProducts.find(
          (p) =>
            p.warehouseId !== warehouseId &&
            p.name.toLowerCase() === product.name.toLowerCase() &&
            p.quantity - p.threshold * 2 > qty / 2
        )

        const transferOption = donor
          ? `Option A: Transfert depuis ${warehouses.find((w) => w.id === donor.warehouseId)?.name ?? "autre entrepôt"} (${Math.floor(donor.quantity - donor.threshold * 2)} unités dispo, coût ${TRANSFER_TRANSPORT_COST_XAF} XAF)`
          : "Option A: Transfert — non disponible"

        const prompt = `Stock critique: ${product.name} à ${warehouse.name}.
${transferOption}
Option B: Commande ${bestSupplier.name} (${qty} unités, ${supplierCost.totalCost} XAF)
Choix optimal en JSON: {"choix":"transfer"|"supplier","raison":"une phrase en français"}`

        const raw = await groqChat(
          "Tu es un expert logistique. Priorise toujours le transfert interne si disponible et moins cher. Réponds UNIQUEMENT en JSON valide.",
          prompt,
          { model: GROQ_MODEL_FAST, maxTokens: 120, temperature: 0.2 }
        )
        const cleaned = raw.replace(/```json/gi, "").replace(/```/g, "").trim()
        groqChoice = JSON.parse(cleaned) as GroqSmartChoice
      }
    } catch (groqErr) {
      logError("smart-order/analyze groq", groqErr)
    }

    const decision = await analyzeAndDecide(productId, warehouseId, groqChoice)

    return NextResponse.json({
      success: true,
      data: decision,
      message: "Décision IA calculée.",
    } satisfies ApiResult<SmartOrderDecision>)
  } catch (error) {
    logError("smart-order/analyze", error)
    return NextResponse.json(
      {
        success: false,
        data: null,
        message: USER_MSG.generic,
      } satisfies ApiResult<SmartOrderDecision>,
      { status: 500 }
    )
  }
}
