import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Plus, X, Minus } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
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
import type { Fazione, OggettoArma, Pg, Png, Statistiche } from '../types'

const EMPTY_FORM = {
  nome: '',
  classe: '',
  razza: '',
  livello: '',
  background: '',
  foto: '',
  fotoId: '',
  fazioneId: '',
  hp: '',
  ca: '',
  iniziativa: '',
  velocita: '',
  statistiche: EMPTY_STATS,
  inventario: [] as string[],
  note: '',
}

type PgFormState = typeof EMPTY_FORM

export default function PgSection() {
  const { items, add, update, remove } = useCollection<Pg>(STORAGE_KEYS.pg)
  const { items: fazioni } = useCollection<Fazione>(STORAGE_KEYS.fazione)
  const { items: oggetti, update: updateOggetto } = useCollection<OggettoArma>(STORAGE_KEYS.oggetti)
  const { items: pngs } = useCollection<Png>(STORAGE_KEYS.png)
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const [isOpen, setIsOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [backstoryId, setBackstoryId] = useState<string | null>(null)
  const [form, setForm] = useState<PgFormState>(EMPTY_FORM)
  const [inventoryDraft, setInventoryDraft] = useState('')

  const sorted = useMemo(
    () => [...items].sort((a, b) => b.dataAggiornamento.localeCompare(a.dataAggiornamento)),
    [items],
  )

  const detailItem = detailId ? (sorted.find((i) => i.id === detailId) ?? null) : null
  const fazioneName = (id?: string) => fazioni.find((f) => f.id === id)?.nome
  const oggettoByNome = (nome: string) => oggetti.find((o) => o.nome === nome)

  // Tutti i pg e png, in un unico elenco omogeneo: serve sia per il menu a
  // tendina dei collegamenti nella scheda backstory, sia per risolvere gli
  // id già collegati (che possono puntare sia a un pg che a un png) in un
  // nome da mostrare.
  const tuttiPersonaggi: PersonaggioRef[] = useMemo(
    () => [
      ...items.map((p) => ({ id: p.id, tipo: 'pg' as const, nome: p.nome })),
      ...pngs.map((p) => ({ id: p.id, tipo: 'png' as const, nome: p.nome })),
    ],
    [items, pngs],
  )
  const collegamentiOf = (id: string): string[] =>
    items.find((p) => p.id === id)?.collegamenti ?? pngs.find((p) => p.id === id)?.collegamenti ?? []

  // Apre automaticamente la scheda di un pg specifico se si arriva da un link esterno
  // (es. dalla scheda di un oggetto assegnato).
  useEffect(() => {
    const id = searchParams.get('pgId')
    if (id) {
      setDetailId(id)
      const next = new URLSearchParams(searchParams)
      next.delete('pgId')
      setSearchParams(next, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  const openNew = () => {
    setForm(EMPTY_FORM)
    setInventoryDraft('')
    setEditingId(null)
    setIsOpen(true)
  }

  const openEdit = (item: Pg) => {
    setForm({
      nome: item.nome,
      classe: item.classe ?? '',
      razza: item.razza ?? '',
      livello: item.livello ?? '',
      background: item.background ?? '',
      foto: item.foto ?? '',
      fotoId: item.fotoId ?? '',
      fazioneId: item.fazioneId ?? '',
      hp: item.hp ?? '',
      ca: item.ca ?? '',
      iniziativa: item.iniziativa ?? '',
      velocita: item.velocita ?? '',
      statistiche: { ...EMPTY_STATS, ...item.statistiche },
      inventario: [...(item.inventario ?? [])],
      note: item.note ?? '',
    })
    setInventoryDraft('')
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

  const addInventoryItem = () => {
    if (!inventoryDraft.trim()) return
    setForm((s) => ({ ...s, inventario: [...s.inventario, inventoryDraft.trim()] }))
    setInventoryDraft('')
  }

  const removeInventoryItem = (idx: number) => {
    setForm((s) => ({ ...s, inventario: s.inventario.filter((_, i) => i !== idx) }))
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (editingId) {
      const previous = items.find((i) => i.id === editingId)
      update(editingId, form as unknown as Partial<Pg>)

      if (previous) {
        const rimossi = previous.inventario.filter((n) => !form.inventario.includes(n))
        rimossi.forEach((nome) => {
          oggetti
            .filter((o) => o.nome === nome && o.pgIds.includes(editingId))
            .forEach((o) => {
              updateOggetto(o.id, { pgIds: o.pgIds.filter((id) => id !== editingId) })
            })
        })
      }
    } else {
      add(form as unknown as Omit<Pg, 'id' | 'dataCreazione' | 'dataAggiornamento'>)
    }
    setIsOpen(false)
  }

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <button
          onClick={openNew}
          className="flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500"
        >
          <Plus className="h-4 w-4" />
          Nuovo pg
        </button>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-xl border border-dashed border-amber-900/40 bg-amber-900/5 px-6 py-14 text-center">
          <p className="font-medium text-amber-100/70">Nessun personaggio giocante ancora</p>
          <p className="mt-1 text-sm text-amber-100/40">
            Aggiungi la scheda del primo membro del party.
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
              onClick={() => setDetailId(item.id)}
              onEdit={() => openEdit(item)}
              onDelete={() => handleDelete(item.id)}
            />
          ))}
        </div>
      )}

      {isOpen && (
        <Modal title={editingId ? `Modifica: ${form.nome || 'PG'}` : 'Nuovo pg'} onClose={close}>
          <form
            onSubmit={handleSubmit}
            className="max-h-[70vh] space-y-5 overflow-y-auto pr-1"
          >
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

            <Field
              label="Nome"
              required
              value={form.nome}
              onChange={(v) => setForm((s) => ({ ...s, nome: v }))}
            />

            <div className="grid grid-cols-3 gap-3">
              <Field
                label="Razza"
                value={form.razza}
                onChange={(v) => setForm((s) => ({ ...s, razza: v }))}
              />
              <Field
                label="Classe"
                value={form.classe}
                onChange={(v) => setForm((s) => ({ ...s, classe: v }))}
              />
              <Field
                label="Livello"
                value={form.livello}
                onChange={(v) => setForm((s) => ({ ...s, livello: v }))}
              />
            </div>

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

            <Field
              label="Background"
              value={form.background}
              onChange={(v) => setForm((s) => ({ ...s, background: v }))}
            />

            <div>
              <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Statistiche
              </h4>
              <div className="grid grid-cols-3 gap-3">
                {STAT_FIELDS.map(({ key, label }) => (
                  <Field
                    key={key}
                    label={label}
                    value={form.statistiche[key]}
                    onChange={(v) =>
                      setForm((s) => ({ ...s, statistiche: { ...s.statistiche, [key]: v } }))
                    }
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-4 gap-3">
              <Field
                label="Punti ferita"
                value={form.hp}
                onChange={(v) => setForm((s) => ({ ...s, hp: v }))}
              />
              <Field
                label="Classe armatura"
                value={form.ca}
                onChange={(v) => setForm((s) => ({ ...s, ca: v }))}
              />
              <Field
                label="Iniziativa"
                value={form.iniziativa}
                onChange={(v) => setForm((s) => ({ ...s, iniziativa: v }))}
              />
              <Field
                label="Velocità"
                value={form.velocita}
                onChange={(v) => setForm((s) => ({ ...s, velocita: v }))}
              />
            </div>

            <div>
              <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Inventario
              </h4>
              <div className="flex gap-2">
                <input
                  value={inventoryDraft}
                  onChange={(e) => setInventoryDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addInventoryItem()
                    }
                  }}
                  placeholder="Aggiungi oggetto..."
                  className="flex-1 rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
                />
                <button
                  type="button"
                  onClick={addInventoryItem}
                  className="rounded-lg border border-amber-900/40 px-3 py-2 text-sm text-amber-100/70 hover:bg-amber-900/20"
                >
                  Aggiungi
                </button>
              </div>
              {form.inventario.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {form.inventario.map((it, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between rounded-md bg-[#14110f] px-3 py-1.5 text-sm text-amber-100/80"
                    >
                      {it}
                      <button
                        type="button"
                        onClick={() => removeInventoryItem(idx)}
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
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Note
              </label>
              <textarea
                rows={3}
                value={form.note}
                onChange={(e) => setForm((s) => ({ ...s, note: e.target.value }))}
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
              <PresentableAvatar src={detailItem.foto} fotoId={detailItem.fotoId} nome={detailItem.nome} size={88} />
              <div>
                <p className="font-medium text-amber-100">{detailItem.nome}</p>
                <p className="text-sm text-amber-100/50">
                  {[
                    detailItem.razza,
                    detailItem.classe,
                    detailItem.livello && `Livello ${detailItem.livello}`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {fazioneName(detailItem.fazioneId) && (
                  <span className="mt-1 inline-block rounded-full bg-amber-900/30 px-2 py-0.5 text-[11px] text-amber-200/70">
                    {fazioneName(detailItem.fazioneId)}
                  </span>
                )}
              </div>
            </div>

            {detailItem.background && <DetailBlock label="Background" value={detailItem.background} />}

            <LevelUpSection item={detailItem} onSave={(patch) => update(detailItem.id, patch)} />

            {detailItem.inventario?.length > 0 && (
              <div>
                <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-amber-100/40">
                  Inventario
                </h4>
                <ul className="space-y-1">
                  {detailItem.inventario.map((it, idx) => {
                    const matched = oggettoByNome(it)
                    return (
                      <li
                        key={idx}
                        className="flex items-center justify-between rounded-md bg-[#14110f] px-3 py-1.5 text-sm text-amber-100/80"
                      >
                        <span>{it}</span>
                        {matched && (
                          <button
                            type="button"
                            onClick={() => navigate(`/oggetti-armi?itemId=${matched.id}`)}
                            title="Apri la scheda in Oggetti e Armi"
                            className="ml-2 h-2 w-2 shrink-0 rounded-full bg-amber-500 hover:bg-amber-400"
                          />
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}

            {detailItem.note && <DetailBlock label="Note" value={detailItem.note} />}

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
              update(item.id, { backstory, collegamenti } as unknown as Partial<Pg>)
              setBackstoryId(null)
            }}
            onClose={() => setBackstoryId(null)}
          />
        )
      })()}
    </div>
  )
}

function LevelUpSection({
  item,
  onSave,
}: {
  item: Pg
  onSave: (patch: Partial<Pg>) => void
}) {
  const [livello, setLivello] = useState(item.livello ?? '')
  const [hp, setHp] = useState(item.hp ?? '')
  const [ca, setCa] = useState(item.ca ?? '')
  const [iniziativa, setIniziativa] = useState(item.iniziativa ?? '')
  const [velocita, setVelocita] = useState(item.velocita ?? '')
  const [stats, setStats] = useState<Statistiche>({ ...EMPTY_STATS, ...item.statistiche })
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setLivello(item.livello ?? '')
    setHp(item.hp ?? '')
    setCa(item.ca ?? '')
    setIniziativa(item.iniziativa ?? '')
    setVelocita(item.velocita ?? '')
    setStats({ ...EMPTY_STATS, ...item.statistiche })
    setSaved(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id])

  const bumpLivello = (delta: number) => {
    setLivello((v) => String((Number(v) || 0) + delta))
  }

  const bumpStat = (key: keyof Statistiche, delta: number) => {
    setStats((s) => ({ ...s, [key]: String((Number(s[key]) || 0) + delta) }))
  }

  const handleSave = () => {
    onSave({ livello, hp, ca, iniziativa, velocita, statistiche: stats })
    setSaved(true)
    setTimeout(() => setSaved(false), 1500)
  }

  return (
    <Collapsible title="Level up e statistiche">
      <div className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
              Livello
            </label>
            <div className="flex items-center gap-1">
              <Stepper onClick={() => bumpLivello(-1)} />
              <input
                value={livello}
                onChange={(e) => setLivello(e.target.value)}
                className="w-14 rounded-lg border border-amber-900/40 bg-[#14110f] px-2 py-2 text-center text-sm text-amber-100 outline-none focus:border-amber-600"
              />
              <Stepper onClick={() => bumpLivello(1)} plus />
            </div>
          </div>
          <div className="min-w-[110px] flex-1">
            <Field label="Punti ferita" value={hp} onChange={setHp} />
          </div>
          <div className="min-w-[110px] flex-1">
            <Field label="Classe armatura" value={ca} onChange={setCa} />
          </div>
          <div className="min-w-[110px] flex-1">
            <Field label="Iniziativa" value={iniziativa} onChange={setIniziativa} />
          </div>
          <div className="min-w-[110px] flex-1">
            <Field label="Velocità" value={velocita} onChange={setVelocita} />
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-amber-100/50">
            Caratteristiche
          </p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {STAT_FIELDS.map(({ key, short }) => (
              <div
                key={key}
                className="rounded-lg border border-amber-900/30 bg-[#14110f] p-2 text-center"
              >
                <p className="mb-1 text-[10px] uppercase text-amber-100/40">{short}</p>
                <div className="flex items-center justify-center gap-1">
                  <Stepper small onClick={() => bumpStat(key, -1)} />
                  <input
                    value={stats[key]}
                    onChange={(e) => setStats((s) => ({ ...s, [key]: e.target.value }))}
                    className="w-9 rounded bg-transparent text-center text-sm text-amber-100 outline-none"
                  />
                  <Stepper small plus onClick={() => bumpStat(key, 1)} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3">
          {saved && <span className="text-xs text-emerald-400">Modifiche salvate</span>}
          <button
            type="button"
            onClick={handleSave}
            className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500"
          >
            Applica modifiche
          </button>
        </div>
      </div>
    </Collapsible>
  )
}

function Stepper({
  onClick,
  plus,
  small,
}: {
  onClick: () => void
  plus?: boolean
  small?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'flex items-center justify-center rounded-md border border-amber-900/40 text-amber-100/70 hover:bg-amber-900/30 hover:text-amber-100',
        small ? 'h-5 w-5' : 'h-8 w-8',
      ].join(' ')}
    >
      {plus ? (
        <Plus className={small ? 'h-3 w-3' : 'h-4 w-4'} />
      ) : (
        <Minus className={small ? 'h-3 w-3' : 'h-4 w-4'} />
      )}
    </button>
  )
}

function Field({
  label,
  value,
  onChange,
  required,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  required?: boolean
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
        {label}
      </label>
      <input
        required={required}
        type="text"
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
