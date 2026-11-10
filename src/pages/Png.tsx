import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import Modal from '../components/Modal'
import Avatar from '../components/Avatar'
import PresentableAvatar from '../components/PresentableAvatar'
import CharacterCard from '../components/CharacterCard'
import Collapsible from '../components/Collapsible'
import BackstoryModal from '../components/BackstoryModal'
import type { PersonaggioRef } from '../components/BackstoryModal'
import { useCollection } from '../store/useCollection'
import { STORAGE_KEYS } from '../store/keys'
import { fileToStoredFotoId } from '../utils/file'
import { STAT_FIELDS, EMPTY_STATS } from '../constants/stats'
import type { Atteggiamento, DatiCombattimento, Fazione, Pg, Png, Quest } from '../types'

const ATTEGGIAMENTO_STYLE: Record<string, string> = {
  alleato: 'bg-emerald-500/15 text-emerald-300',
  neutrale: 'bg-slate-500/15 text-slate-300',
  ostile: 'bg-red-500/15 text-red-300',
  sconosciuto: 'bg-amber-500/15 text-amber-300',
}

const ATTEGGIAMENTO_LABEL: Record<string, string> = {
  alleato: 'Alleato',
  neutrale: 'Neutrale',
  ostile: 'Ostile',
  sconosciuto: 'Sconosciuto',
}

const EMPTY_COMBAT: DatiCombattimento = {
  hp: '',
  ca: '',
  iniziativa: '',
  attacchi: '',
  incantesimi: '',
  equipaggiamento: '',
  debolezzeImmunita: '',
  tratti: '',
  statistiche: EMPTY_STATS,
}

const EMPTY_FORM = {
  nome: '',
  ruolo: '',
  luogo: '',
  atteggiamento: 'neutrale' as Atteggiamento,
  foto: '',
  fotoId: '',
  fazioneId: '',
  questId: '',
  descrizione: '',
  combattimento: EMPTY_COMBAT,
}

type PngFormState = typeof EMPTY_FORM

export default function PngSection() {
  const { items, add, update, remove } = useCollection<Png>(STORAGE_KEYS.png)
  const { items: fazioni } = useCollection<Fazione>(STORAGE_KEYS.fazione)
  const { items: quest } = useCollection<Quest>(STORAGE_KEYS.quest)
  const { items: pgs } = useCollection<Pg>(STORAGE_KEYS.pg)
  const [searchParams, setSearchParams] = useSearchParams()

  const [isOpen, setIsOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [backstoryId, setBackstoryId] = useState<string | null>(null)
  const [form, setForm] = useState<PngFormState>(EMPTY_FORM)

  const sorted = useMemo(
    () => [...items].sort((a, b) => b.dataAggiornamento.localeCompare(a.dataAggiornamento)),
    [items],
  )

  const detailItem = detailId ? (sorted.find((i) => i.id === detailId) ?? null) : null

  const fazioneName = (id?: string) => fazioni.find((f) => f.id === id)?.nome
  const questTitolo = (id?: string) => quest.find((q) => q.id === id)?.titolo

  // Vedi Pg.tsx: stesso meccanismo per il menu a tendina dei collegamenti
  // nella scheda backstory, condiviso tra pg e png.
  const tuttiPersonaggi: PersonaggioRef[] = useMemo(
    () => [
      ...pgs.map((p) => ({ id: p.id, tipo: 'pg' as const, nome: p.nome })),
      ...items.map((p) => ({ id: p.id, tipo: 'png' as const, nome: p.nome })),
    ],
    [items, pgs],
  )
  const collegamentiOf = (id: string): string[] =>
    pgs.find((p) => p.id === id)?.collegamenti ?? items.find((p) => p.id === id)?.collegamenti ?? []

  // Apre automaticamente la scheda di un png specifico se si arriva da un
  // link esterno (es. da un token sulla mappa).
  useEffect(() => {
    const id = searchParams.get('pngId')
    if (id) {
      setDetailId(id)
      const next = new URLSearchParams(searchParams)
      next.delete('pngId')
      setSearchParams(next, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  const openNew = () => {
    setForm(EMPTY_FORM)
    setEditingId(null)
    setIsOpen(true)
  }

  const openEdit = (item: Png) => {
    setForm({
      nome: item.nome,
      ruolo: item.ruolo ?? '',
      luogo: item.luogo ?? '',
      atteggiamento: item.atteggiamento,
      foto: item.foto ?? '',
      fotoId: item.fotoId ?? '',
      fazioneId: item.fazioneId ?? '',
      questId: item.questId ?? '',
      descrizione: item.descrizione,
      combattimento: {
        ...EMPTY_COMBAT,
        ...item.combattimento,
        statistiche: { ...EMPTY_STATS, ...item.combattimento?.statistiche },
      },
    })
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
      update(editingId, form as unknown as Partial<Png>)
    } else {
      add(form as unknown as Omit<Png, 'id' | 'dataCreazione' | 'dataAggiornamento'>)
    }
    setIsOpen(false)
  }

  const hasCombatData = (c?: DatiCombattimento) => {
    if (!c) return false
    const flatValues = [
      c.hp,
      c.ca,
      c.iniziativa,
      c.attacchi,
      c.incantesimi,
      c.equipaggiamento,
      c.debolezzeImmunita,
      c.tratti,
    ]
    const hasFlat = flatValues.some((v) => v && v.trim() !== '')
    const hasStats = c.statistiche
      ? Object.values(c.statistiche).some((v) => v && v.trim() !== '')
      : false
    return hasFlat || hasStats
  }

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <button
          onClick={openNew}
          className="flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500"
        >
          <Plus className="h-4 w-4" />
          Nuovo png
        </button>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-xl border border-dashed border-amber-900/40 bg-amber-900/5 px-6 py-14 text-center">
          <p className="font-medium text-amber-100/70">Nessun png ancora</p>
          <p className="mt-1 text-sm text-amber-100/40">
            Aggiungi il primo personaggio non giocante.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {sorted.map((item) => (
            <CharacterCard
              key={item.id}
              nome={item.nome}
              foto={item.foto}
              fotoId={item.fotoId}
              badge={ATTEGGIAMENTO_LABEL[item.atteggiamento] ?? item.atteggiamento}
              onClick={() => setDetailId(item.id)}
              onEdit={() => openEdit(item)}
              onDelete={() => handleDelete(item.id)}
            />
          ))}
        </div>
      )}

      {isOpen && (
        <Modal title={editingId ? `Modifica: ${form.nome || 'PNG'}` : 'Nuovo png'} onClose={close}>
          <form onSubmit={handleSubmit} className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
            <div className="flex items-center gap-4">
              <Avatar src={form.foto} fotoId={form.fotoId} size={80} />
              <label className="cursor-pointer rounded-lg border border-amber-900/40 px-3 py-1.5 text-xs text-amber-100/70 hover:bg-amber-900/20">
                Carica foto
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

            <TextField
              label="Nome"
              required
              value={form.nome}
              onChange={(v) => setForm((s) => ({ ...s, nome: v }))}
            />

            <div className="grid grid-cols-2 gap-3">
              <TextField
                label="Ruolo"
                value={form.ruolo}
                onChange={(v) => setForm((s) => ({ ...s, ruolo: v }))}
                placeholder="Es. locandiere, mercante..."
              />
              <TextField
                label="Luogo"
                value={form.luogo}
                onChange={(v) => setForm((s) => ({ ...s, luogo: v }))}
                placeholder="Dove si trova"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Atteggiamento verso il party
              </label>
              <select
                value={form.atteggiamento}
                onChange={(e) =>
                  setForm((s) => ({ ...s, atteggiamento: e.target.value as Atteggiamento }))
                }
                className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
              >
                <option value="alleato">Alleato</option>
                <option value="neutrale">Neutrale</option>
                <option value="ostile">Ostile</option>
                <option value="sconosciuto">Sconosciuto</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                  Fazione
                </label>
                <select
                  value={form.fazioneId}
                  onChange={(e) => setForm((s) => ({ ...s, fazioneId: e.target.value }))}
                  className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
                >
                  <option value="">Nessuna</option>
                  {fazioni.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                  Quest collegata
                </label>
                <select
                  value={form.questId}
                  onChange={(e) => setForm((s) => ({ ...s, questId: e.target.value }))}
                  className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
                >
                  <option value="">Nessuna</option>
                  {quest.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.titolo}
                    </option>
                  ))}
                </select>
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

            <Collapsible title="Dati di combattimento">
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  <TextField
                    label="Hp"
                    value={form.combattimento.hp ?? ''}
                    onChange={(v) =>
                      setForm((s) => ({ ...s, combattimento: { ...s.combattimento, hp: v } }))
                    }
                  />
                  <TextField
                    label="CA"
                    value={form.combattimento.ca ?? ''}
                    onChange={(v) =>
                      setForm((s) => ({ ...s, combattimento: { ...s.combattimento, ca: v } }))
                    }
                  />
                  <TextField
                    label="Iniziativa"
                    value={form.combattimento.iniziativa ?? ''}
                    onChange={(v) =>
                      setForm((s) => ({
                        ...s,
                        combattimento: { ...s.combattimento, iniziativa: v },
                      }))
                    }
                  />
                </div>
                <TextAreaField
                  label="Attacchi"
                  value={form.combattimento.attacchi ?? ''}
                  onChange={(v) =>
                    setForm((s) => ({ ...s, combattimento: { ...s.combattimento, attacchi: v } }))
                  }
                />
                <TextAreaField
                  label="Incantesimi"
                  value={form.combattimento.incantesimi ?? ''}
                  onChange={(v) =>
                    setForm((s) => ({
                      ...s,
                      combattimento: { ...s.combattimento, incantesimi: v },
                    }))
                  }
                />
                <TextAreaField
                  label="Equipaggiamento"
                  value={form.combattimento.equipaggiamento ?? ''}
                  onChange={(v) =>
                    setForm((s) => ({
                      ...s,
                      combattimento: { ...s.combattimento, equipaggiamento: v },
                    }))
                  }
                />
                <TextAreaField
                  label="Debolezze / Immunità"
                  value={form.combattimento.debolezzeImmunita ?? ''}
                  onChange={(v) =>
                    setForm((s) => ({
                      ...s,
                      combattimento: { ...s.combattimento, debolezzeImmunita: v },
                    }))
                  }
                />
                <TextAreaField
                  label="Tratti"
                  value={form.combattimento.tratti ?? ''}
                  onChange={(v) =>
                    setForm((s) => ({ ...s, combattimento: { ...s.combattimento, tratti: v } }))
                  }
                />

                <Collapsible title="Punti caratteristica">
                  <div className="grid grid-cols-3 gap-3">
                    {STAT_FIELDS.map(({ key, label }) => (
                      <TextField
                        key={key}
                        label={label}
                        value={form.combattimento.statistiche?.[key] ?? ''}
                        onChange={(v) =>
                          setForm((s) => ({
                            ...s,
                            combattimento: {
                              ...s.combattimento,
                              statistiche: {
                                ...(s.combattimento.statistiche ?? EMPTY_STATS),
                                [key]: v,
                              },
                            },
                          }))
                        }
                      />
                    ))}
                  </div>
                </Collapsible>
              </div>
            </Collapsible>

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
              <PresentableAvatar src={detailItem.foto} fotoId={detailItem.fotoId} nome={detailItem.nome} size={88} />
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-medium text-amber-100">{detailItem.nome}</p>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${ATTEGGIAMENTO_STYLE[detailItem.atteggiamento] ?? ''}`}
                  >
                    {ATTEGGIAMENTO_LABEL[detailItem.atteggiamento] ?? detailItem.atteggiamento}
                  </span>
                </div>
                {(detailItem.ruolo || detailItem.luogo) && (
                  <p className="text-sm text-amber-100/50">
                    {[detailItem.ruolo, detailItem.luogo].filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>
            </div>

            {(fazioneName(detailItem.fazioneId) || questTitolo(detailItem.questId)) && (
              <div className="flex flex-wrap gap-1.5">
                {fazioneName(detailItem.fazioneId) && (
                  <span className="rounded-full bg-amber-900/30 px-2 py-0.5 text-[11px] text-amber-200/70">
                    Fazione: {fazioneName(detailItem.fazioneId)}
                  </span>
                )}
                {questTitolo(detailItem.questId) && (
                  <span className="rounded-full bg-amber-900/30 px-2 py-0.5 text-[11px] text-amber-200/70">
                    Quest: {questTitolo(detailItem.questId)}
                  </span>
                )}
              </div>
            )}

            {detailItem.descrizione && (
              <DetailBlock label="Descrizione" value={detailItem.descrizione} />
            )}

            <Collapsible
              title="Dati di combattimento"
              defaultOpen={hasCombatData(detailItem.combattimento)}
            >
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <StatPill label="Hp" value={detailItem.combattimento?.hp} />
                  <StatPill label="CA" value={detailItem.combattimento?.ca} />
                  <StatPill label="Iniziativa" value={detailItem.combattimento?.iniziativa} />
                </div>
                {detailItem.combattimento?.attacchi && (
                  <DetailBlock label="Attacchi" value={detailItem.combattimento.attacchi} />
                )}
                {detailItem.combattimento?.incantesimi && (
                  <DetailBlock label="Incantesimi" value={detailItem.combattimento.incantesimi} />
                )}
                {detailItem.combattimento?.equipaggiamento && (
                  <DetailBlock
                    label="Equipaggiamento"
                    value={detailItem.combattimento.equipaggiamento}
                  />
                )}
                {detailItem.combattimento?.debolezzeImmunita && (
                  <DetailBlock
                    label="Debolezze / Immunità"
                    value={detailItem.combattimento.debolezzeImmunita}
                  />
                )}
                {detailItem.combattimento?.tratti && (
                  <DetailBlock label="Tratti" value={detailItem.combattimento.tratti} />
                )}

                <Collapsible
                  title="Punti caratteristica"
                  defaultOpen={Object.values(detailItem.combattimento?.statistiche ?? {}).some(
                    (v) => v && v.trim() !== '',
                  )}
                >
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {STAT_FIELDS.map(({ key, short }) => (
                      <div
                        key={key}
                        className="rounded-lg border border-amber-900/30 bg-[#14110f] p-2 text-center"
                      >
                        <p className="text-[10px] uppercase text-amber-100/40">{short}</p>
                        <p className="text-sm font-medium text-amber-100">
                          {detailItem.combattimento?.statistiche?.[key] || '—'}
                        </p>
                      </div>
                    ))}
                  </div>
                </Collapsible>

                {!hasCombatData(detailItem.combattimento) && (
                  <p className="text-sm text-amber-100/40">Nessun dato di combattimento inserito.</p>
                )}
              </div>
            </Collapsible>

            <div className="rounded-lg border border-amber-900/30 bg-[#14110f] p-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-medium uppercase tracking-wide text-amber-100/40">Backstory</h4>
                <button
                  type="button"
                  onClick={() => setBackstoryId(detailItem.id)}
                  className="text-xs font-medium text-amber-300 hover:underline"
                >
                  {detailItem.backstory ? 'Modifica' : 'Aggiungi'}
                </button>
              </div>
              {detailItem.backstory ? (
                <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-sm text-amber-100/70">
                  {detailItem.backstory}
                </p>
              ) : (
                <p className="mt-2 text-sm text-amber-100/30">Nessuna backstory ancora.</p>
              )}
              {(detailItem.collegamenti?.length ?? 0) > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {detailItem.collegamenti!.map((id) => {
                    const ref = tuttiPersonaggi.find((p) => p.id === id)
                    if (!ref) return null
                    return (
                      <span
                        key={id}
                        className="rounded-full bg-amber-900/30 px-2 py-0.5 text-[11px] text-amber-200/70"
                      >
                        {ref.nome} ({ref.tipo.toUpperCase()})
                      </span>
                    )
                  })}
                </div>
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

      {backstoryId && (() => {
        const item = items.find((i) => i.id === backstoryId)
        if (!item) return null
        return (
          <BackstoryModal
            nome={item.nome}
            backstory={item.backstory ?? ''}
            collegamenti={item.collegamenti ?? []}
            opzioni={tuttiPersonaggi.filter((p) => p.id !== item.id)}
            collegatoDa={tuttiPersonaggi.filter(
              (p) => p.id !== item.id && collegamentiOf(p.id).includes(item.id),
            )}
            onSave={({ backstory, collegamenti }) => {
              update(item.id, { backstory, collegamenti } as unknown as Partial<Png>)
              setBackstoryId(null)
            }}
            onClose={() => setBackstoryId(null)}
          />
        )
      })()}
    </div>
  )
}

function TextField({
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

function TextAreaField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
        {label}
      </label>
      <textarea
        rows={2}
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

function StatPill({ label, value }: { label: string; value?: string }) {
  return (
    <div className="rounded-lg border border-amber-900/30 bg-[#14110f] p-2 text-center">
      <p className="text-[10px] uppercase text-amber-100/40">{label}</p>
      <p className="text-sm font-medium text-amber-100">{value || '—'}</p>
    </div>
  )
}
