import { NextResponse } from "next/server"
import { groqConversation } from "@/lib/groq"
import {
  buildEnrichedChatContext,
  appendIntentionTags,
} from "@/lib/chat/enriched-context"
import { USER_MSG, logError } from "@/lib/user-errors"
import type { ApiResult, ChatMessage, ChatResponse } from "@/types"

interface ChatRequestBody {
  message: string
  conversationHistory?: ChatMessage[]
}

export async function POST(
  request: Request
): Promise<NextResponse<ApiResult<ChatResponse>>> {
  let body: ChatRequestBody
  try {
    body = (await request.json()) as ChatRequestBody
  } catch {
    return NextResponse.json(
      { success: false, data: null, message: "Corps JSON invalide." },
      { status: 400 }
    )
  }

  if (!body.message?.trim()) {
    return NextResponse.json(
      { success: false, data: null, message: "Message requis." },
      { status: 400 }
    )
  }

  try {
    const ctx = await buildEnrichedChatContext()

    const history = (body.conversationHistory ?? [])
      .slice(-6)
      .map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      }))

    const systemPrompt = `Tu es RADAR, l'assistant IA de Supply Chain Radar.
Expert en logistique et gestion des stocks au Cameroun.

=== ÉTAT ACTUEL DU SYSTÈME ===
${ctx.promptBlock}

Réponds en français, max 120 mots.
Sois précis et actionnable.
Utilise des emojis logistiques.

Si l'utilisateur veut commander → ajoute [ACTION:ORDER:{produit}] en fin de réponse.
Si rapport demandé → ajoute [ACTION:REPORT] en fin de réponse.`

    let response = await groqConversation(
      systemPrompt,
      [...history, { role: "user", content: body.message.trim() }],
      { maxTokens: 300 }
    )

    response = appendIntentionTags(
      body.message.trim(),
      response,
      ctx.topCritical
    )

    return NextResponse.json({
      success: true,
      data: { response: response.trim(), timestamp: new Date().toISOString() },
      message: "Réponse générée.",
    })
  } catch (error) {
    logError("chat", error)
    return NextResponse.json(
      { success: false, data: null, message: USER_MSG.chat },
      { status: 500 }
    )
  }
}
