import { NextResponse } from "next/server"
import { groqChat } from "@/lib/groq"
import {
  searchKnowledge,
  computeRagConfidence,
} from "@/lib/rag/knowledge-service"
import { USER_MSG, logError } from "@/lib/user-errors"
import type { ApiResult, RagQueryResult } from "@/types"

const RAG_SYSTEM =
  "Tu es un expert en logistique supply chain. " +
  "Utilise le contexte fourni pour répondre de manière précise. " +
  "Cite les sources si pertinent. Réponds en français, max 150 mots."

export async function POST(
  request: Request
): Promise<NextResponse<ApiResult<RagQueryResult>>> {
  let body: { question?: string }
  try {
    body = (await request.json()) as { question?: string }
  } catch {
    return NextResponse.json(
      { success: false, data: null, message: "JSON invalide." },
      { status: 400 }
    )
  }

  const question = body.question?.trim()
  if (!question) {
    return NextResponse.json(
      { success: false, data: null, message: "Question requise." },
      { status: 400 }
    )
  }

  try {
    const sources = await searchKnowledge(question, 3)
    const context = sources
      .map((s) => `[${s.title}]\n${s.content}`)
      .join("\n\n")

    const userMessage = `=== BASE DE CONNAISSANCES ===
${context}

=== QUESTION ===
${question}`

    const answer = await groqChat(RAG_SYSTEM, userMessage)

    const data: RagQueryResult = {
      answer: answer.trim(),
      sources,
      confidence: computeRagConfidence(sources),
    }

    return NextResponse.json({
      success: true,
      data,
      message: "Réponse expertise générée.",
    })
  } catch (error) {
    logError("rag-query", error)
    return NextResponse.json(
      { success: false, data: null, message: USER_MSG.expertise },
      { status: 500 }
    )
  }
}
