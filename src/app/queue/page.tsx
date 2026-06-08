'use client'

import { useState } from 'react'
import type { QueueItem, MessageStatus, MessageCategory } from '@/types'

const SEED_ITEMS: QueueItem[] = [
  {
    id: '1',
    message: 'Dzień dobry, chciałbym zamówić 50 sztuk produktu X. Czy możliwy jest rabat przy takiej ilości?',
    company: 'Sklep meblowy Premium',
    category: 'zamówienie',
    priority: 'high',
    draft_reply:
      'Dzień dobry! Dziękujemy za zainteresowanie naszą ofertą. Przy zamówieniu 50 sztuk produktu X przysługuje rabat 15%. Czy mogę poprosić o dane do wyceny?',
    confidence: 0.94,
    status: 'pending',
    created_at: new Date().toISOString(),
  },
  {
    id: '2',
    message: 'Kiedy przyjedzie moja paczka? Zamówiłam tydzień temu i nic.',
    company: 'Sklep meblowy Premium',
    category: 'reklamacja',
    priority: 'high',
    draft_reply:
      'Przepraszamy za niedogodności. Proszę o numer zamówienia — sprawdzimy status wysyłki i wrócimy do Pani w ciągu 2 godzin.',
    confidence: 0.91,
    status: 'pending',
    created_at: new Date(Date.now() - 120_000).toISOString(),
  },
  {
    id: '3',
    message: 'Jakie są godziny otwarcia w weekend?',
    company: 'Sklep meblowy Premium',
    category: 'pytanie',
    priority: 'low',
    draft_reply: 'Jesteśmy otwarci w soboty w godz. 10:00–18:00. W niedziele sklep jest nieczynny.',
    confidence: 0.98,
    status: 'pending',
    created_at: new Date(Date.now() - 300_000).toISOString(),
  },
]

const CATEGORY_STYLES: Record<MessageCategory, string> = {
  zamówienie: 'bg-emerald-900/40 text-emerald-400 border border-emerald-700/40',
  pytanie: 'bg-blue-900/40 text-blue-400 border border-blue-700/40',
  reklamacja: 'bg-red-900/40 text-red-400 border border-red-700/40',
  spam: 'bg-zinc-800 text-zinc-500 border border-zinc-700',
}

const PRIORITY_DOT: Record<string, string> = {
  high: 'bg-red-400',
  medium: 'bg-amber-400',
  low: 'bg-zinc-500',
}

export default function QueuePage() {
  const [items, setItems] = useState<QueueItem[]>(SEED_ITEMS)
  const [filter, setFilter] = useState<MessageCategory | 'all'>('all')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')

  // --- Step 3: add-message form state ---
  const [showForm, setShowForm] = useState(false)
  const [formMessage, setFormMessage] = useState('')
  const [formCompany, setFormCompany] = useState('')
  const [formLoading, setFormLoading] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  function handleAction(id: string, action: MessageStatus) {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, status: action } : item)))
    if (editingId === id) setEditingId(null)
  }

  function handleEditReply(id: string, newReply: string) {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, draft_reply: newReply } : item)))
  }

  function startEdit(item: QueueItem) {
    setEditingId(item.id)
    setEditValue(item.draft_reply)
  }

  function saveEdit(id: string) {
    handleEditReply(id, editValue)
    setEditingId(null)
  }

  async function handleAddMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!formMessage.trim() || !formCompany.trim()) return
    setFormLoading(true)
    setFormError(null)
    try {
      const res = await fetch('/api/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: formMessage.trim(), company: formCompany.trim() }),
      })
      if (!res.ok) {
        const err = await res.json() as { error: string }
        throw new Error(err.error ?? 'Błąd API')
      }
      const data = await res.json() as Omit<QueueItem, 'id' | 'message' | 'company' | 'status' | 'created_at'>
      const newItem: QueueItem = {
        id: crypto.randomUUID(),
        message: formMessage.trim(),
        company: formCompany.trim(),
        status: 'pending',
        created_at: new Date().toISOString(),
        ...data,
      }
      setItems((prev) => [newItem, ...prev])
      setFormMessage('')
      setFormCompany('')
      setShowForm(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Nieznany błąd')
    } finally {
      setFormLoading(false)
    }
  }

  const visible = filter === 'all' ? items : items.filter((i) => i.category === filter)
  const countPending = items.filter((i) => i.status === 'pending').length
  const countApproved = items.filter((i) => i.status === 'approved').length
  const countRejected = items.filter((i) => i.status === 'rejected').length

  return (
    <main className="min-h-screen p-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <p className="text-xs uppercase tracking-widest text-zinc-500 mb-1">Cliqy Studio</p>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <h1 className="text-2xl font-bold text-zinc-100">Panel weryfikacji</h1>
          <button
            onClick={() => { setShowForm((v) => !v); setFormError(null) }}
            className="px-4 py-2 rounded-lg text-xs font-medium bg-white text-black hover:bg-zinc-200 transition-colors"
          >
            {showForm ? '✕ Anuluj' : '+ Dodaj wiadomość'}
          </button>
        </div>

        {/* Stats */}
        <div className="flex gap-4 mt-3 flex-wrap">
          <span className="text-xs text-zinc-400">
            <span className="font-semibold text-amber-400">{countPending}</span> oczekujących
          </span>
          <span className="text-xs text-zinc-400">
            <span className="font-semibold text-emerald-400">{countApproved}</span> zatwierdzonych
          </span>
          <span className="text-xs text-zinc-400">
            <span className="font-semibold text-red-400">{countRejected}</span> odrzuconych
          </span>
          <span className="text-xs text-zinc-600">{items.length} łącznie</span>
        </div>
      </div>

      {/* Add-message form (Step 3) */}
      {showForm && (
        <form
          onSubmit={handleAddMessage}
          className="mb-6 rounded-xl border p-5 flex flex-col gap-3"
          style={{ background: 'var(--card)', borderColor: 'var(--border)' }}
        >
          <p className="text-sm font-medium text-zinc-300">Nowa wiadomość do klasyfikacji</p>
          <input
            className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-3 py-2 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-zinc-500"
            placeholder="Firma (np. Sklep meblowy Premium)"
            value={formCompany}
            onChange={(e) => setFormCompany(e.target.value)}
            disabled={formLoading}
          />
          <textarea
            className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-3 py-2 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-zinc-500 resize-none"
            placeholder="Treść wiadomości od klienta…"
            rows={3}
            value={formMessage}
            onChange={(e) => setFormMessage(e.target.value)}
            disabled={formLoading}
          />
          {formError && <p className="text-xs text-red-400">{formError}</p>}
          <button
            type="submit"
            disabled={formLoading || !formMessage.trim() || !formCompany.trim()}
            className="self-start px-4 py-2 rounded-lg text-xs font-medium bg-white text-black hover:bg-zinc-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {formLoading ? 'Klasyfikuję…' : 'Klasyfikuj i dodaj do kolejki'}
          </button>
        </form>
      )}

      {/* Category filter */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {(['all', 'zamówienie', 'pytanie', 'reklamacja', 'spam'] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              filter === cat
                ? 'bg-white text-black'
                : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
            }`}
          >
            {cat === 'all' ? 'Wszystkie' : cat}
          </button>
        ))}
      </div>

      {/* Message list */}
      <div className="flex flex-col gap-4">
        {visible.length === 0 && (
          <p className="text-zinc-500 text-sm py-12 text-center">Brak elementów w tej kategorii.</p>
        )}

        {visible.map((item) => (
          <article
            key={item.id}
            className={`rounded-xl border p-5 transition-opacity ${item.status !== 'pending' ? 'opacity-50' : ''}`}
            style={{ background: 'var(--card)', borderColor: 'var(--border)' }}
          >
            {/* Card header */}
            <div className="flex items-start justify-between gap-4 mb-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${CATEGORY_STYLES[item.category]}`}>
                  {item.category}
                </span>
                <span className="flex items-center gap-1 text-xs text-zinc-500">
                  <span className={`w-1.5 h-1.5 rounded-full ${PRIORITY_DOT[item.priority]}`} />
                  {item.priority}
                </span>
                <span className="text-xs text-zinc-600">{item.company}</span>
              </div>
              <span className="text-xs text-zinc-600 shrink-0">
                {new Date(item.created_at).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>

            {/* Client message */}
            <div className="mb-3">
              <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Wiadomość</p>
              <p className="text-sm text-zinc-200">{item.message}</p>
            </div>

            {/* AI draft */}
            <div className="mb-4 p-3 rounded-lg bg-zinc-900/60 border border-zinc-800">
              <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">
                Draft AI · {Math.round(item.confidence * 100)}% pewności
              </p>
              {editingId === item.id ? (
                <textarea
                  className="w-full bg-zinc-900 border border-zinc-600 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-zinc-400 resize-none"
                  rows={3}
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  autoFocus
                />
              ) : (
                <p className="text-sm text-zinc-300">{item.draft_reply}</p>
              )}
            </div>

            {/* Actions */}
            {item.status === 'pending' && (
              <div className="flex gap-2 flex-wrap">
                {editingId === item.id ? (
                  <>
                    <button
                      onClick={() => saveEdit(item.id)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-900/40 text-emerald-400 border border-emerald-700/40 hover:bg-emerald-800/50 transition-colors"
                    >
                      ✅ Zatwierdź po edycji
                    </button>
                    <button
                      onClick={() => { saveEdit(item.id); handleAction(item.id, 'approved') }}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-900/40 text-emerald-400 border border-emerald-700/40 hover:bg-emerald-800/50 transition-colors"
                    >
                      ✅ Zapisz i zatwierdź
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-800 text-zinc-400 border border-zinc-700 hover:bg-zinc-700 transition-colors"
                    >
                      Anuluj
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => handleAction(item.id, 'approved')}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-900/40 text-emerald-400 border border-emerald-700/40 hover:bg-emerald-800/50 transition-colors"
                    >
                      ✅ Zatwierdź
                    </button>
                    <button
                      onClick={() => startEdit(item)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-800 text-zinc-300 border border-zinc-700 hover:bg-zinc-700 transition-colors"
                    >
                      ✏️ Edytuj
                    </button>
                    <button
                      onClick={() => handleAction(item.id, 'rejected')}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-900/40 text-red-400 border border-red-700/40 hover:bg-red-800/50 transition-colors"
                    >
                      ❌ Odrzuć
                    </button>
                  </>
                )}
              </div>
            )}

            {item.status !== 'pending' && (
              <p className="text-xs text-zinc-600 italic">
                {item.status === 'approved' ? '✅ Zatwierdzone' : '❌ Odrzucone'}
              </p>
            )}
          </article>
        ))}
      </div>
    </main>
  )
}
