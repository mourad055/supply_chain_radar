import { supabase } from "@/lib/supabase"
import { USER_MSG, logError } from "@/lib/user-errors"

export interface KnowledgeResult {
  content: string
  title: string
  category: string
  relevanceScore: number
}

export interface RagQueryResult {
  answer: string
  sources: KnowledgeResult[]
  confidence: number
}

interface KnowledgeRow {
  id: number
  title: string
  content: string
  category: string
  embedding_keywords: string
}

const FALLBACK_DOCS: KnowledgeResult[] = [
  {
    title: "EOQ — Quantité économique de commande",
    content:
      "EOQ = sqrt((2 * D * S) / H). Appliquer un facteur de sécurité 1,2-1,5 pour le contexte camerounais.",
    category: "approvisionnement",
    relevanceScore: 1,
  },
  {
    title: "Niveaux d'alerte stock",
    content:
      "Critique ≤ seuil, Attention ≤ 1,5× seuil, Nominal au-dessus. Réaction sous 48h.",
    category: "alertes",
    relevanceScore: 0.8,
  },
]

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2)
}

function scoreDocument(
  queryTokens: string[],
  doc: KnowledgeRow
): number {
  const titleTokens = tokenize(doc.title)
  const keywordTokens = tokenize(doc.embedding_keywords)
  const contentTokens = tokenize(doc.content)

  let score = 0
  for (const q of queryTokens) {
    if (titleTokens.some((t) => t.includes(q) || q.includes(t))) score += 3
    if (keywordTokens.some((t) => t.includes(q) || q.includes(t))) score += 2
    const contentHits = contentTokens.filter(
      (t) => t.includes(q) || q.includes(t)
    ).length
    score += Math.min(5, contentHits)
  }
  return score
}

export async function searchKnowledge(
  query: string,
  limit = 3
): Promise<KnowledgeResult[]> {
  const queryTokens = tokenize(query)
  if (queryTokens.length === 0) return FALLBACK_DOCS.slice(0, limit)

  try {
    const { data, error } = await supabase.from("knowledge_base").select("*")
    if (error || !data?.length) return FALLBACK_DOCS.slice(0, limit)

    const scored = (data as KnowledgeRow[])
      .map((doc) => ({
        doc,
        score: scoreDocument(queryTokens, doc),
      }))
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)

    if (scored.length === 0) return FALLBACK_DOCS.slice(0, limit)

    return scored.map(({ doc, score }) => ({
      title: doc.title,
      content: doc.content,
      category: doc.category,
      relevanceScore: score,
    }))
  } catch {
    return FALLBACK_DOCS.slice(0, limit)
  }
}

/** Construit le prompt RAG (utilisé côté route API Groq). */
export function buildRagPrompt(
  userQuestion: string,
  sources: KnowledgeResult[]
): string {
  const contextBlock = sources
    .map((s, i) => `Document ${i + 1} : ${s.title}\n${s.content}`)
    .join("\n\n")

  return `Tu es un expert en logistique supply chain.

=== CONTEXTE (Base de connaissances) ===
${contextBlock}

=== QUESTION ===
${userQuestion}

Réponds en utilisant le contexte fourni.
Cite les sources si pertinent.
Réponse en français, max 150 mots.`
}

export function computeRagConfidence(
  sources: KnowledgeResult[]
): number {
  const maxScore = Math.max(...sources.map((s) => s.relevanceScore), 1)
  return Math.min(
    100,
    Math.round(((sources[0]?.relevanceScore ?? 0) / maxScore) * 100)
  )
}

export async function addToKnowledge(doc: {
  title: string
  content: string
  category: string
  embedding_keywords: string
}): Promise<{ success: boolean; message: string }> {
  try {
    const { error } = await supabase.from("knowledge_base").insert(doc)
    if (error) throw error
    return { success: true, message: "Document ajouté." }
  } catch (error) {
    logError("addToKnowledge", error)
    return {
      success: false,
      message: USER_MSG.save,
    }
  }
}
