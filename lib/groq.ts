// Service Groq centralisé (server-only — /app/api uniquement).
import Groq from "groq-sdk"

function getApiKey(): string {
  const key = process.env.GROQ_API_KEY
  if (!key || key.trim() === "") {
    throw new Error("GROQ_API_KEY manquante dans .env.local")
  }
  return key
}

let groqClient: Groq | null = null

function getGroq(): Groq {
  if (!groqClient) {
    groqClient = new Groq({ apiKey: getApiKey() })
  }
  return groqClient
}

/** Modèle principal : Llama 3.3 70B — rapide, gratuit, excellent en français. */
export const GROQ_MODEL = "llama-3.3-70b-versatile"

/** Modèle léger pour les tâches simples. */
export const GROQ_MODEL_FAST = "llama-3.1-8b-instant"

export async function groqChat(
  systemPrompt: string,
  userMessage: string,
  options?: {
    model?: string
    maxTokens?: number
    temperature?: number
  }
): Promise<string> {
  const completion = await getGroq().chat.completions.create({
    model: options?.model ?? GROQ_MODEL,
    max_tokens: options?.maxTokens ?? 1024,
    temperature: options?.temperature ?? 0.7,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userMessage },
    ],
  })
  return completion.choices[0]?.message?.content ?? ""
}

export async function groqJSON<T>(
  systemPrompt: string,
  userMessage: string
): Promise<T> {
  const text = await groqChat(
    systemPrompt +
      "\nRéponds UNIQUEMENT en JSON valide." +
      "\nSans markdown, sans texte avant ou après.",
    userMessage,
    { temperature: 0.3 }
  )
  const cleaned = text
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim()
  return JSON.parse(cleaned) as T
}

export async function groqConversation(
  systemPrompt: string,
  messages: { role: "user" | "assistant"; content: string }[],
  options?: { maxTokens?: number }
): Promise<string> {
  const completion = await getGroq().chat.completions.create({
    model: GROQ_MODEL,
    max_tokens: options?.maxTokens ?? 512,
    temperature: 0.8,
    messages: [{ role: "system", content: systemPrompt }, ...messages],
  })
  return completion.choices[0]?.message?.content ?? ""
}
