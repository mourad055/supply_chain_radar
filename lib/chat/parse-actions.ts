export interface ParsedChatAction {
  type: "ORDER" | "REPORT"
  productName?: string
  quantity?: number
}

const ORDER_RE = /\[ACTION:ORDER:([^:\]]+):(\d+)\]/g
const REPORT_RE = /\[ACTION:REPORT\]/g

export function parseChatActions(content: string): ParsedChatAction[] {
  const actions: ParsedChatAction[] = []
  let match: RegExpExecArray | null

  while ((match = ORDER_RE.exec(content)) !== null) {
    actions.push({
      type: "ORDER",
      productName: match[1].trim(),
      quantity: Number(match[2]),
    })
  }

  if (REPORT_RE.test(content)) {
    actions.push({ type: "REPORT" })
  }

  return actions
}

export function stripActionTags(content: string): string {
  return content
    .replace(/\[ACTION:ORDER:[^\]]+\]/g, "")
    .replace(/\[ACTION:REPORT\]/g, "")
    .trim()
}
