import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Plus, X } from 'lucide-react'
import Modal from '../components/Modal'
import Avatar from '../components/Avatar'
import PresentableAvatar from '../components/PresentableAvatar'
import CharacterCard from '../components/CharacterCard'
import { useCollection } from '../store/useCollection'
import { STORAGE_KEYS } from '../store/keys'
import { fileToDataUrl } from '../utils/file'
import type { Luogo, Png, Quest } from '../types'

const EMPTY_FORM = {
  nome: '',
  tipo: '',
  descrizione: '',
  foto: '',
  sottozone: [] as string[],
  pngIds: [] as string[],
  pngNarrativi: '',
  questIds: [] as string[],
  oggettiTrovabili: '',
}

type LuogoFormState = typeof EMPTY_FORM

export default function LuoghiPage() {
  const { items, add, update, remove } = useCollection<Luogo>(STORAGE_KEYS.luoghi)
  const { items: pngs } = useCollection<Png>(STORAGE_KEYS.png)
  const { items: quest } = useCollection<Quest>(STORAGE_KEYS.quest)

  const [isOpen, setIsOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [form, setForm] = useState<LuogoFormState>(EMPTY_FORM)
  const [sottozonaDraft, setSottozonaDraft] = useState('')

  const sorted = useMemo(
    () => [...items].sort((a, b) => b.dataAggiornamento.localeCompare(a.dataAggiornamento)),
    [items],
  )

  const detailItem = detailId ? (sorted.find((i) => i.id === detailId) ?? null) : null

  const openNew = () => {
    setForm(EMPTY_FORM)
    setSottozonaDraft('')
    setEditingId(null)
    setIsOpen(true)
  }

  const openEdit = (item: Luogo) => {
    setForm({
      nome: item.nome,
      tipo: item.tipo ?? '',
      descrizione: item.descrizione,
      foto: item.foto ?? '',
      sottozone: [...(item.sottozone ?? [])],
      pngIds: [...(item.pngIds ?? [])],
      pngNarrativi: item.pngNarrativi ?? '',
      questIds: [...(item.questIds ?? [])],
      oggettiTrovabili: item.oggettiTrovabili ?? '',
    })
    setSottozonaDraft('')
    setEditingId(item.id)
    setIsOpen(true)
  }

  const close = () => setIsOpen(false)

  const handleDelete = (id: string) => {
    remove(id)
    setDetailId((cur) => (cur === id ? null : cur))
  }

  const handlePhoto = async (file: File | undefined) => {
    if (!file) return
    const dataUrl = await fileToDataUrl(file)
    setForm((s) => ({ ...s, foto: dataUrl }))
  }

  const addSottozona = () => {
    if (!sottozonaDraft.trim()) return
    setForm((s) => ({ ...s, sottozone: [...s.sottozone, sottozonaDraft.trim()] }))
    setSottozonaDraft('')
  }

  const removeSottozona = (idx: number) => {
    setForm((s) => ({ ...s, sottozone: s.sottozone.filter((_, i) => i !== idx) }))
  }

  const togglePng = (id: string) => {
    setForm((s) => ({
      ...s,
      pngIds: s.pngIds.includes(id) ? s.pngIds.filter((p) => p !== id) : [...s.pngIds, id],
    }))
  }

  const toggleQuest = (id: string) => {
    setForm((s) => ({
      ...s,
      questIds: s.questIds.includes(id) ? s.questIds.filter((q) => q !== id) : [...s.questIds, id],
    }))
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (editingId) {
      update(editingId, form as unknown as Partial<Luogo>)
    } else {
      add(form as unknown as Omit<Luogo, 'id' | 'dataCreazione' | 'dataAggiornamento'>)
    }
    setIsOpen(false)
  }

  return (
    <div className="p-8">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-amber-100">Luoghi</h1>
          <p className="mt-1 text-sm text-amber-100/50">
            Città, dungeon e luoghi rilevanti del mondo di gioco.
          </p>
        </div>
        <button
          onClick={openNew}
          className="flex shrink-0 items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500"
        >
          <Plus className="h-4 w-4" />
          Nuovo luogo
        </button>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-xl border border-dashed border-amber-900/40 bg-amber-900/5 px-6 py-14 text-center">
          <p className="font-medium text-amber-100/70">Nessun luogo ancora</p>
          <p className="mt-1 text-sm text-amber-100/40">Aggiungi il primo luogo della tua campagna.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {sorted.map((item) => (
            <CharacterCard
              key={item.id}
              nome={item.nome}
              foto={item.foto}
              onClick={() => setDetailId(item.id)}
              onEdit={() => openEdit(item)}
              onDelete={() => handleDelete(item.id)}
            />
          ))}
        </div>
      )}

      {isOpen && (
        <Modal title={editingId ? `Modifica: ${form.nome || 'luogo'}` : 'Nuovo luogo'} onClose={close}>
          <form onSubmit={handleSubmit} className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
            <div className="flex items-center gap-4">
              <Avatar src={form.foto} size={80} />
              <label className="cursor-pointer rounded-lg border border-amber-900/40 px-3 py-1.5 text-xs text-amber-100/70 hover:bg-amber-900/20">
                Carica foto
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handlePhoto(e.target.files?.[0])}
                />
              </label>
              {form.foto && (
                <button
                  type="button"
                  onClick={() => setForm((s) => ({ ...s, foto: '' }))}
                  className="text-xs text-amber-100/40 hover:text-red-300"
                >
                  Rimuovi
                </button>
              )}
            </div>

            <Field
              label="Nome"
              required
              value={form.nome}
              onChange={(v) => setForm((s) => ({ ...s, nome: v }))}
            />
            <Field
              label="Tipo"
              value={form.tipo}
              onChange={(v) => setForm((s) => ({ ...s, tipo: v }))}
              placeholder="Città, dungeon, regione..."
            />
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Descrizione
              </label>
              <textarea
                rows={4}
                value={form.descrizione}
                onChange={(e) => setForm((s) => ({ ...s, descrizione: e.target.value }))}
                className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
              />
            </div>

            <div>
              <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Sottozone
              </h4>
              <div className="flex gap-2">
                <input
                  value={sottozonaDraft}
                  onChange={(e) => setSottozonaDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addSottozona()
                    }
                  }}
                  placeholder="Es. Il porto, il mercato, le catacombe..."
                  className="flex-1 rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
                />
                <button
                  type="button"
                  onClick={addSottozona}
                  className="rounded-lg border border-amber-900/40 px-3 py-2 text-sm text-amber-100/70 hover:bg-amber-900/20"
                >
                  Aggiungi
                </button>
              </div>
              {form.sottozone.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {form.sottozone.map((s, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between rounded-md bg-[#14110f] px-3 py-1.5 text-sm text-amber-100/80"
                    >
                      {s}
                      <button
                        type="button"
                        onClick={() => removeSottozona(idx)}
                        className="text-amber-100/40 hover:text-red-300"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Png presenti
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

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Altri png (non ancora schedati)
              </label>
              <textarea
                rows={3}
                placeholder="Descrivi liberamente altri personaggi presenti in questo luogo, senza doverli creare come png..."
                value={form.pngNarrativi}
                onChange={(e) => setForm((s) => ({ ...s, pngNarrativi: e.target.value }))}
                className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
              />
            </div>

            <div>
              <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Quest collegate
              </h4>
              {quest.length === 0 ? (
                <p className="text-sm text-amber-100/40">
                  Non hai ancora creato nessuna quest da poter selezionare.
                </p>
              ) : (
                <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-amber-900/30 p-2">
                  {quest.map((q) => (
                    <label
                      key={q.id}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm text-amber-100/80 hover:bg-amber-900/20"
                    >
                      <input
                        type="checkbox"
                        checked={form.questIds.includes(q.id)}
                        onChange={() => toggleQuest(q.id)}
                        className="accent-amber-600"
                      />
                      {q.titolo}
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Possibili oggetti trovabili
              </label>
              <textarea
                rows={3}
                placeholder="Descrivi liberamente cosa si potrebbe trovare in questo luogo..."
                value={form.oggettiTrovabili}
                onChange={(e) => setForm((s) => ({ ...s, oggettiTrovabili: e.target.value }))}
                className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
              />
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
        <Modal title={detailItem.nome} onClose={() => setDetailId(null)}>
          <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
            <div className="flex items-center gap-4">
              <PresentableAvatar src={detailItem.foto} nome={detailItem.nome} size={88} />
              <div>
                <p className="font-medium text-amber-100">{detailItem.nome}</p>
                {detailItem.tipo && (
                  <span className="mt-1 inline-block rounded-full bg-amber-900/30 px-2 py-0.5 text-[11px] text-amber-200/70">
                    {detailItem.tipo}
                  </span>
                )}
              </div>
            </div>

            {detailItem.descrizione && (
              <DetailBlock label="Descrizione" value={detailItem.descrizione} />
            )}

            {detailItem.sottozone?.length > 0 && (
              <div>
                <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-amber-100/40">
                  Sottozone
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {detailItem.sottozone.map((s, idx) => (
                    <span
                      key={idx}
                      className="rounded-full bg-[#14110f] px-2.5 py-1 text-xs text-amber-100/80"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-amber-100/40">
                Png presenti
              </h4>
              {detailItem.pngIds?.length > 0 ? (
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {detailItem.pngIds.map((id) => {
                    const p = pngs.find((x) => x.id === id)
                    if (!p) return null
                    return <CharacterCard key={p.id} nome={p.nome} foto={p.foto} />
                  })}
                </div>
              ) : (
                <p className="text-sm text-amber-100/40">Nessun png collegato a questo luogo.</p>
              )}
            </div>

            {detailItem.pngNarrativi && (
              <DetailBlock label="Altri png presenti" value={detailItem.pngNarrativi} />
            )}

            {detailItem.questIds?.length > 0 && (
              <div>
                <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-amber-100/40">
                  Quest collegate
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {detailItem.questIds.map((id) => {
                    const q = quest.find((x) => x.id === id)
                    if (!q) return null
                    return (
                      <span
                        key={id}
                        className="rounded-full bg-amber-900/30 px-2.5 py-1 text-xs text-amber-200/70"
                      >
                        {q.titolo}
                      </span>
                    )
                  })}
                </div>
              </div>
            )}

            {detailItem.oggettiTrovabili && (
              <DetailBlock label="Possibili oggetti trovabili" value={detailItem.oggettiTrovabili} />
            )}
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
