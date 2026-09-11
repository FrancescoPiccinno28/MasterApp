import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import Modal from '../components/Modal'
import CharacterCard from '../components/CharacterCard'
import { useCollection } from '../store/useCollection'
import { STORAGE_KEYS } from '../store/keys'
import type { Idea, Luogo, Pg, Png } from '../types'

const EMPTY_FORM = {
  titolo: '',
  contenuto: '',
  luoghiIds: [] as string[],
  pgIds: [] as string[],
  pngIds: [] as string[],
}

type IdeaFormState = typeof EMPTY_FORM

export default function IdeaPage() {
  const { items, add, update, remove } = useCollection<Idea>(STORAGE_KEYS.idee)
  const { items: luoghi } = useCollection<Luogo>(STORAGE_KEYS.luoghi)
  const { items: pgs } = useCollection<Pg>(STORAGE_KEYS.pg)
  const { items: pngs } = useCollection<Png>(STORAGE_KEYS.png)

  const [isOpen, setIsOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [form, setForm] = useState<IdeaFormState>(EMPTY_FORM)

  const sorted = useMemo(
    () => [...items].sort((a, b) => b.dataAggiornamento.localeCompare(a.dataAggiornamento)),
    [items],
  )

  const detailItem = detailId ? (sorted.find((i) => i.id === detailId) ?? null) : null

  const openNew = () => {
    setForm(EMPTY_FORM)
    setEditingId(null)
    setIsOpen(true)
  }

  const openEdit = (item: Idea) => {
    setForm({
      titolo: item.titolo,
      contenuto: item.contenuto,
      luoghiIds: [...(item.luoghiIds ?? [])],
      pgIds: [...(item.pgIds ?? [])],
      pngIds: [...(item.pngIds ?? [])],
    })
    setEditingId(item.id)
    setIsOpen(true)
  }

  const close = () => setIsOpen(false)

  const handleDelete = (id: string) => {
    remove(id)
    setDetailId((cur) => (cur === id ? null : cur))
  }

  const toggleLuogo = (id: string) => {
    setForm((s) => ({
      ...s,
      luoghiIds: s.luoghiIds.includes(id) ? s.luoghiIds.filter((l) => l !== id) : [...s.luoghiIds, id],
    }))
  }

  const togglePg = (id: string) => {
    setForm((s) => ({
      ...s,
      pgIds: s.pgIds.includes(id) ? s.pgIds.filter((p) => p !== id) : [...s.pgIds, id],
    }))
  }

  const togglePng = (id: string) => {
    setForm((s) => ({
      ...s,
      pngIds: s.pngIds.includes(id) ? s.pngIds.filter((p) => p !== id) : [...s.pngIds, id],
    }))
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (editingId) {
      update(editingId, form as unknown as Partial<Idea>)
    } else {
      add(form as unknown as Omit<Idea, 'id' | 'dataCreazione' | 'dataAggiornamento'>)
    }
    setIsOpen(false)
  }

  return (
    <div className="p-8">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-amber-100">Idea</h1>
          <p className="mt-1 text-sm text-amber-100/50">
            Spunti e idee da sviluppare per le prossime sessioni.
          </p>
        </div>
        <button
          onClick={openNew}
          className="flex shrink-0 items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500"
        >
          <Plus className="h-4 w-4" />
          Nuova idea
        </button>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-xl border border-dashed border-amber-900/40 bg-amber-900/5 px-6 py-14 text-center">
          <p className="font-medium text-amber-100/70">Nessuna idea ancora</p>
          <p className="mt-1 text-sm text-amber-100/40">Annota la prima idea per la campagna.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((item) => (
            <div
              key={item.id}
              onClick={() => setDetailId(item.id)}
              className="group relative cursor-pointer rounded-xl border border-amber-900/30 bg-[#1b1712] p-4 hover:border-amber-700/50"
            >
              <div className="absolute right-3 top-3 z-10 hidden gap-1 group-hover:flex">
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    openEdit(item)
                  }}
                  className="rounded-md bg-[#1b1712]/80 p-1.5 text-amber-100/70 hover:bg-amber-900/60 hover:text-amber-100"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handleDelete(item.id)
                  }}
                  className="rounded-md bg-[#1b1712]/80 p-1.5 text-amber-100/70 hover:bg-red-900/60 hover:text-red-200"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <h3 className="mb-1 pr-12 font-medium text-amber-100">{item.titolo}</h3>
              <p className="line-clamp-4 text-sm text-amber-100/60">{item.contenuto}</p>
            </div>
          ))}
        </div>
      )}

      {isOpen && (
        <Modal title={editingId ? `Modifica: ${form.titolo || 'idea'}` : 'Nuova idea'} onClose={close}>
          <form onSubmit={handleSubmit} className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
            <Field
              label="Titolo"
              required
              value={form.titolo}
              onChange={(v) => setForm((s) => ({ ...s, titolo: v }))}
            />
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Descrizione
              </label>
              <textarea
                rows={4}
                value={form.contenuto}
                onChange={(e) => setForm((s) => ({ ...s, contenuto: e.target.value }))}
                className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
              />
            </div>

            <div>
              <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Luoghi collegati (opzionale)
              </h4>
              {luoghi.length === 0 ? (
                <p className="text-sm text-amber-100/40">
                  Non hai ancora creato nessun luogo da poter selezionare.
                </p>
              ) : (
                <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-amber-900/30 p-2">
                  {luoghi.map((l) => (
                    <label
                      key={l.id}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm text-amber-100/80 hover:bg-amber-900/20"
                    >
                      <input
                        type="checkbox"
                        checked={form.luoghiIds.includes(l.id)}
                        onChange={() => toggleLuogo(l.id)}
                        className="accent-amber-600"
                      />
                      {l.nome}
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Pg collegati (opzionale)
              </h4>
              {pgs.length === 0 ? (
                <p className="text-sm text-amber-100/40">
                  Non hai ancora creato nessun pg da poter selezionare.
                </p>
              ) : (
                <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-amber-900/30 p-2">
                  {pgs.map((p) => (
                    <label
                      key={p.id}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm text-amber-100/80 hover:bg-amber-900/20"
                    >
                      <input
                        type="checkbox"
                        checked={form.pgIds.includes(p.id)}
                        onChange={() => togglePg(p.id)}
                        className="accent-amber-600"
                      />
                      {p.nome}
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Png collegati (opzionale)
              </h4>
              {pngs.length === 0 ? (
                <p className="text-sm text-amber-100/40">
                  Non hai ancora creato nessun png da poter selezionare.
                </p>
              ) : (
                <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-amber-900/30 p-2">
                  {pngs.map((p) => (
                    <label
                      key={p.id}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm text-amber-100/80 hover:bg-amber-900/20"
                    >
                      <input
                        type="checkbox"
                        checked={form.pngIds.includes(p.id)}
                        onChange={() => togglePng(p.id)}
                        className="accent-amber-600"
                      />
                      {p.nome}
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-amber-900/30 pt-4">
              <button
                type="button"
                onClick={close}
                className="rounded-lg px-4 py-2 text-sm text-amber-100/60 hover:bg-amber-900/20"
              >
                Annulla
              </button>
              <button
                type="submit"
                className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500"
              >
                Salva
              </button>
            </div>
          </form>
        </Modal>
      )}

      {detailItem && (
        <Modal title={detailItem.titolo} onClose={() => setDetailId(null)}>
          <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
            {detailItem.contenuto && (
              <DetailBlock label="Descrizione" value={detailItem.contenuto} />
            )}

            <div>
              <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-amber-100/40">
                Luoghi collegati
              </h4>
              {detailItem.luoghiIds?.length > 0 ? (
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {detailItem.luoghiIds.map((id) => {
                    const l = luoghi.find((x) => x.id === id)
                    if (!l) return null
                    return <CharacterCard key={l.id} nome={l.nome} foto={l.foto} />
                  })}
                </div>
              ) : (
                <p className="text-sm text-amber-100/40">Nessun luogo collegato a questa idea.</p>
              )}
            </div>

            <div>
              <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-amber-100/40">
                Pg collegati
              </h4>
              {detailItem.pgIds?.length > 0 ? (
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {detailItem.pgIds.map((id) => {
                    const p = pgs.find((x) => x.id === id)
                    if (!p) return null
                    return <CharacterCard key={p.id} nome={p.nome} foto={p.foto} badge="PG" />
                  })}
                </div>
              ) : (
                <p className="text-sm text-amber-100/40">Nessun pg collegato a questa idea.</p>
              )}
            </div>

            <div>
              <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-amber-100/40">
                Png collegati
              </h4>
              {detailItem.pngIds?.length > 0 ? (
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {detailItem.pngIds.map((id) => {
                    const p = pngs.find((x) => x.id === id)
                    if (!p) return null
                    return <CharacterCard key={p.id} nome={p.nome} foto={p.foto} badge="PNG" />
                  })}
                </div>
              ) : (
                <p className="text-sm text-amber-100/40">Nessun png collegato a questa idea.</p>
              )}
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-2 border-t border-amber-900/30 pt-4">
            <button
              onClick={() => setDetailId(null)}
              className="rounded-lg px-4 py-2 text-sm text-amber-100/60 hover:bg-amber-900/20"
            >
              Chiudi
            </button>
            <button
              onClick={() => {
                const item = detailItem
                setDetailId(null)
                openEdit(item)
              }}
              className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500"
            >
              Modifica
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function Field({
  label,
  value,
  onChange,
  required,
  placeholder,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  required?: boolean
  placeholder?: string
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
        {label}
      </label>
      <input
        required={required}
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
      />
    </div>
  )
}

function DetailBlock({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <h4 className="mb-1 text-xs font-medium uppercase tracking-wide text-amber-100/40">{label}</h4>
      <p className="whitespace-pre-wrap text-sm text-amber-100/80">{value}</p>
    </div>
  )
}
