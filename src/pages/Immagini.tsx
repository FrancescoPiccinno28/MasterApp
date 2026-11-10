import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Plus, Search } from 'lucide-react'
import Modal from '../components/Modal'
import Avatar from '../components/Avatar'
import CharacterCard from '../components/CharacterCard'
import PresentableAvatar from '../components/PresentableAvatar'
import { useCollection } from '../store/useCollection'
import { STORAGE_KEYS } from '../store/keys'
import { fileToStoredFotoId } from '../utils/file'
import type { ImmagineCard } from '../types'

const EMPTY_FORM = {
  nome: '',
  foto: '',
  fotoId: '',
}

type ImmagineFormState = typeof EMPTY_FORM

export default function ImmaginiPage() {
  const { items, add, update, remove } = useCollection<ImmagineCard>(STORAGE_KEYS.immagini)

  const [isOpen, setIsOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [form, setForm] = useState<ImmagineFormState>(EMPTY_FORM)
  const [query, setQuery] = useState('')

  const sorted = useMemo(
    () => [...items].sort((a, b) => b.dataAggiornamento.localeCompare(a.dataAggiornamento)),
    [items],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return sorted
    return sorted.filter((i) => i.nome.toLowerCase().includes(q))
  }, [sorted, query])

  const detailItem = detailId ? (items.find((i) => i.id === detailId) ?? null) : null

  const openNew = () => {
    setForm(EMPTY_FORM)
    setEditingId(null)
    setIsOpen(true)
  }

  const openEdit = (item: ImmagineCard) => {
    setForm({ nome: item.nome, foto: item.foto ?? '', fotoId: item.fotoId ?? '' })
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
    const fotoId = await fileToStoredFotoId(file)
    setForm((s) => ({ ...s, foto: '', fotoId }))
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (editingId) {
      update(editingId, form as unknown as Partial<ImmagineCard>)
    } else {
      add(form as unknown as Omit<ImmagineCard, 'id' | 'dataCreazione' | 'dataAggiornamento'>)
    }
    setIsOpen(false)
  }

  return (
    <div className="p-8">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-amber-100">Immagini</h1>
          <p className="mt-1 text-sm text-amber-100/50">
            Raccolta di immagini da mostrare al tavolo o sullo schermo spettatore.
          </p>
        </div>
        <button
          onClick={openNew}
          className="flex shrink-0 items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500"
        >
          <Plus className="h-4 w-4" />
          Nuova immagine
        </button>
      </div>

      <div className="relative mb-6 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-100/40" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cerca per nome..."
          className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] py-2 pl-9 pr-3 text-sm text-amber-100 outline-none focus:border-amber-600"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-amber-900/40 bg-amber-900/5 px-6 py-14 text-center">
          <p className="font-medium text-amber-100/70">
            {items.length === 0 ? 'Nessuna immagine ancora' : 'Nessun risultato'}
          </p>
          <p className="mt-1 text-sm text-amber-100/40">
            {items.length === 0
              ? 'Aggiungi la prima immagine della tua collezione.'
              : 'Prova con un altro nome.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((item) => (
            <CharacterCard
              key={item.id}
              nome={item.nome}
              foto={item.foto}
              fotoId={item.fotoId}
              onClick={() => setDetailId(item.id)}
              onEdit={() => openEdit(item)}
              onDelete={() => handleDelete(item.id)}
            />
          ))}
        </div>
      )}

      {isOpen && (
        <Modal
          title={editingId ? `Modifica: ${form.nome || 'immagine'}` : 'Nuova immagine'}
          onClose={close}
        >
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="flex items-center gap-4">
              <Avatar src={form.foto} fotoId={form.fotoId} size={80} />
              <label className="cursor-pointer rounded-lg border border-amber-900/40 px-3 py-1.5 text-xs text-amber-100/70 hover:bg-amber-900/20">
                Carica immagine
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handlePhoto(e.target.files?.[0])}
                />
              </label>
              {(form.foto || form.fotoId) && (
                <button
                  type="button"
                  onClick={() => setForm((s) => ({ ...s, foto: '', fotoId: '' }))}
                  className="text-xs text-amber-100/40 hover:text-red-300"
                >
                  Rimuovi
                </button>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Nome
              </label>
              <input
                required
                type="text"
                value={form.nome}
                onChange={(e) => setForm((s) => ({ ...s, nome: e.target.value }))}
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
          <div className="flex flex-col items-center gap-4 py-2">
            <PresentableAvatar src={detailItem.foto} fotoId={detailItem.fotoId} nome={detailItem.nome} size={220} />
            <p className="font-medium text-amber-100">{detailItem.nome}</p>
            <p className="text-xs text-amber-100/40">
              Clicca l'immagine per ingrandirla e presentarla sullo schermo spettatore.
            </p>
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
