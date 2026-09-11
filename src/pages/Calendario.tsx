import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Plus, Pencil, Trash2, Clock, CalendarDays, Settings2 } from 'lucide-react'
import Modal from '../components/Modal'
import { useCollection } from '../store/useCollection'
import { useGameClock } from '../store/GameClockContext'
import { STORAGE_KEYS } from '../store/keys'
import type { Evento } from '../types'

const EMPTY_FORM = { titolo: '', giorno: '', ora: '', descrizione: '' }
type EventoFormState = typeof EMPTY_FORM

export default function CalendarioPage() {
  const { items, add, update, remove } = useCollection<Evento>(STORAGE_KEYS.eventi)
  const { clock, avanzaOra, avanzaGiorno, setGiorno, setOra } = useGameClock()

  const [isOpen, setIsOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<EventoFormState>({ ...EMPTY_FORM, giorno: String(clock.giorno) })

  const [isSetTimeOpen, setIsSetTimeOpen] = useState(false)
  const [giornoInput, setGiornoInput] = useState(String(clock.giorno))
  const [oraInput, setOraInput] = useState(String(clock.ora))

  const sorted = useMemo(() => {
    return [...items].sort((a, b) => {
      const ga = Number(a.giorno) || 0
      const gb = Number(b.giorno) || 0
      if (ga !== gb) return ga - gb
      return (Number(a.ora) || 0) - (Number(b.ora) || 0)
    })
  }, [items])

  const isPassato = (e: Evento) => {
    const g = Number(e.giorno) || 0
    const o = Number(e.ora) || 0
    return g < clock.giorno || (g === clock.giorno && o < clock.ora)
  }

  const prossimoId = sorted.find((e) => !isPassato(e))?.id

  const openNew = () => {
    setForm({ ...EMPTY_FORM, giorno: String(clock.giorno) })
    setEditingId(null)
    setIsOpen(true)
  }

  const openEdit = (item: Evento) => {
    setForm({
      titolo: item.titolo,
      giorno: item.giorno,
      ora: item.ora ?? '',
      descrizione: item.descrizione ?? '',
    })
    setEditingId(item.id)
    setIsOpen(true)
  }

  const close = () => setIsOpen(false)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (editingId) {
      update(editingId, form as unknown as Partial<Evento>)
    } else {
      add(form as unknown as Omit<Evento, 'id' | 'dataCreazione' | 'dataAggiornamento'>)
    }
    setIsOpen(false)
  }

  const openSetTime = () => {
    setGiornoInput(String(clock.giorno))
    setOraInput(String(clock.ora))
    setIsSetTimeOpen(true)
  }

  const handleSetTime = (e: FormEvent) => {
    e.preventDefault()
    setGiorno(Number(giornoInput) || 0)
    setOra(Number(oraInput) || 0)
    setIsSetTimeOpen(false)
  }

  return (
    <div className="p-8">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-amber-100">Calendario</h1>
          <p className="mt-1 text-sm text-amber-100/50">
            Tieni traccia del tempo di gioco e degli eventi della campagna.
          </p>
        </div>
        <button
          onClick={openNew}
          className="flex shrink-0 items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500"
        >
          <Plus className="h-4 w-4" />
          Nuovo evento
        </button>
      </div>

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-900/30 bg-[#1b1712] p-5">
        <div className="flex items-center gap-3">
          <CalendarDays className="h-6 w-6 text-amber-500" />
          <div>
            <p className="text-xs uppercase tracking-wide text-amber-100/40">Tempo di gioco</p>
            <p className="text-lg font-semibold text-amber-100">
              Giorno {clock.giorno} · Ore {String(clock.ora).padStart(2, '0')}:00
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={openSetTime}
            className="flex items-center gap-2 rounded-lg border border-amber-900/40 px-4 py-2 text-sm text-amber-100/80 hover:bg-amber-900/20"
          >
            <Settings2 className="h-4 w-4" />
            Imposta data
          </button>
          <button
            onClick={() => avanzaOra(1)}
            className="flex items-center gap-2 rounded-lg border border-amber-900/40 px-4 py-2 text-sm text-amber-100/80 hover:bg-amber-900/20"
          >
            <Clock className="h-4 w-4" />
            +1 ora
          </button>
          <button
            onClick={() => avanzaGiorno(1)}
            className="flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500"
          >
            <CalendarDays className="h-4 w-4" />
            +1 giorno
          </button>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-xl border border-dashed border-amber-900/40 bg-amber-900/5 px-6 py-14 text-center">
          <p className="font-medium text-amber-100/70">Nessun evento in programma</p>
          <p className="mt-1 text-sm text-amber-100/40">
            Aggiungi il primo evento della tua campagna.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {sorted.map((item) => {
            const passato = isPassato(item)
            const prossimo = item.id === prossimoId
            return (
              <div
                key={item.id}
                className={[
                  'group relative flex items-start gap-4 rounded-xl border p-4',
                  prossimo
                    ? 'border-amber-600/60 bg-amber-900/10'
                    : passato
                      ? 'border-amber-900/20 bg-[#1b1712]/60 opacity-50'
                      : 'border-amber-900/30 bg-[#1b1712]',
                ].join(' ')}
              >
                <div className="flex w-16 shrink-0 flex-col items-center rounded-lg border border-amber-900/30 bg-[#14110f] py-2">
                  <span className="text-[10px] uppercase text-amber-100/40">Giorno</span>
                  <span className="text-lg font-semibold text-amber-100">{item.giorno}</span>
                  {item.ora && (
                    <span className="text-[10px] text-amber-100/40">
                      {String(item.ora).padStart(2, '0')}:00
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate font-medium text-amber-100">{item.titolo}</h3>
                    {prossimo && (
                      <span className="rounded-full bg-amber-600/20 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                        Prossimo
                      </span>
                    )}
                  </div>
                  {item.descrizione && (
                    <p className="mt-1 whitespace-pre-wrap text-sm text-amber-100/60">
                      {item.descrizione}
                    </p>
                  )}
                </div>

                <div className="hidden shrink-0 gap-1 group-hover:flex">
                  <button
                    onClick={() => openEdit(item)}
                    className="rounded-md p-1.5 text-amber-100/50 hover:bg-amber-900/30 hover:text-amber-100"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => remove(item.id)}
                    className="rounded-md p-1.5 text-amber-100/50 hover:bg-red-900/40 hover:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {isOpen && (
        <Modal title={editingId ? 'Modifica evento' : 'Nuovo evento'} onClose={close}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Titolo
              </label>
              <input
                required
                type="text"
                value={form.titolo}
                onChange={(e) => setForm((s) => ({ ...s, titolo: e.target.value }))}
                className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                  Giorno di gioco
                </label>
                <input
                  required
                  type="text"
                  value={form.giorno}
                  onChange={(e) => setForm((s) => ({ ...s, giorno: e.target.value }))}
                  className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                  Ora (0-23)
                </label>
                <input
                  type="text"
                  placeholder="Opzionale"
                  value={form.ora}
                  onChange={(e) => setForm((s) => ({ ...s, ora: e.target.value }))}
                  className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
                />
              </div>
            </div>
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
            <div className="flex justify-end gap-2 pt-2">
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

      {isSetTimeOpen && (
        <Modal title="Imposta tempo di gioco" onClose={() => setIsSetTimeOpen(false)}>
          <form onSubmit={handleSetTime} className="space-y-4">
            <p className="text-sm text-amber-100/50">
              Usalo per correggere il giorno o l'ora corrente, ad esempio se hai fatto avanzare il
              tempo per sbaglio.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                  Giorno
                </label>
                <input
                  type="text"
                  value={giornoInput}
                  onChange={(e) => setGiornoInput(e.target.value)}
                  className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                  Ora (0-23)
                </label>
                <input
                  type="text"
                  value={oraInput}
                  onChange={(e) => setOraInput(e.target.value)}
                  className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsSetTimeOpen(false)}
                className="rounded-lg px-4 py-2 text-sm text-amber-100/60 hover:bg-amber-900/20"
              >
                Annulla
              </button>
              <button
                type="submit"
                className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500"
              >
                Imposta
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
