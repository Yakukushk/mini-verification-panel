import { NextResponse } from 'next/server'
import OpenAI from 'openai'
import type { ClassifyRequest, ClassifyResponse } from '@/types'

const MODEL = 'gpt-4o-mini' as const
const MAX_TOKENS = 300

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export async function POST(req: Request): Promise<NextResponse<ClassifyResponse | { error: string }>> {
  const body: ClassifyRequest = await req.json()

  if (!body.message?.trim() || !body.company?.trim()) {
    return NextResponse.json({ error: 'Pola "message" i "company" są wymagane.' }, { status: 400 })
  }

  const completion = await openai.chat.completions.create({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: `Jesteś asystentem klasyfikacji wiadomości dla polskich firm.
Sklasyfikuj wiadomość klienta i wygeneruj zwięzły szkic odpowiedzi.

Zwróć JSON z dokładnie tymi polami:
- category: "zamówienie" | "pytanie" | "reklamacja" | "spam"
- priority: "high" | "medium" | "low"
- draft_reply: gotowy szkic odpowiedzi po polsku, dopasowany tonem do firmy i kategorii (max 2 zdania)
- confidence: liczba 0-1 wyrażająca pewność klasyfikacji

Zasady priorytetu:
- high: reklamacje, pilne zamówienia, problemy wymagające natychmiastowej reakcji
- medium: standardowe zamówienia, pytania o produkty/usługi
- low: ogólne pytania informacyjne, spam`,
      },
      {
        role: 'user',
        content: `Firma: ${body.company}\nWiadomość klienta: ${body.message}`,
      },
    ],
  })

  const raw = completion.choices[0]?.message?.content ?? ''
  const parsed = JSON.parse(raw) as ClassifyResponse

  const confidence = Math.min(1, Math.max(0, Number(parsed.confidence) || 0))

  return NextResponse.json({
    category: parsed.category,
    priority: parsed.priority,
    draft_reply: parsed.draft_reply,
    confidence,
  })
}
