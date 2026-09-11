import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Modal from '../components/Modal'
import Avatar from '../components/Avatar'
import PresentableAvatar from '../components/PresentableAvatar'
import { useCollection } from '../store/useCollection'
import { STORAGE_KEYS } from '../store/keys'
import { fileToDataUrl } from '../utils/file'
import type { OggettoArma, Pg, PesoArma, TipoArmatura, TipoDanno, TipoOggetto } from '../types'

const TIPO_LABEL: Record<TipoOggetto, string> = {
  arma: 'Arma',
  armatura: 'Armatura',
  oggetto: 'Oggetto',
  consumabile: 'Consumabile',
}

const TIPO_DANNO_LABEL: Record<TipoDanno, string> = {
  tagliente: 'Tagliente',
  contundente: 'Contundente',
  perforante: 'Perforante',
  elementale: 'Elementale',
}

const EMPTY_FORM = {
  nome: '',
  tipo: 'oggetto' as TipoOggetto,
  rarita: '',
  descrizione: '',
  danno: '',
  pesoArma: 'leggera' as PesoArma,
  tipoDanno: 'tagliente' as TipoDanno,
  elemento: '',
  bonusCa: '',
  tipoArmatura: 'leggera' as TipoArmatura,
  pgIds: [] as string[],
  foto: '',
}

type OggettoFormState = typeof EMPTY_FORM

export default function OggettiArmiPage() {
  const { items, add, update, remove } = useCollection<OggettoArma>(STORAGE_KEYS.oggetti)
  const { items: pgs, update: updatePg } = useCollection<Pg>(STORAGE_KEYS.pg)
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const [isOpen, setIsOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [form, setForm] = useState<OggettoFormState>(EMPTY_FORM)

  const sorted = useMemo(
    () => [...items].sort((a, b) => b.dataAggiornamento.localeCompare(a.dataAggiornamento)),
    [items],
  )

  const detailItem = detailId ? (sorted.find((i) => i.id === detailId) ?? null) : null
  const pgName = (id: string) => pgs.find((p) => p.id === id)?.nome

  // Apre automaticamente un oggetto specifico se si arriva da un link esterno
  // (es. dal pallino nell'inventario di un pg).
  useEffect(() => {
    const id = searchParams.get('itemId')
    if (id) {
      setDetailId(id)
      const next = new URLSearchParams(searchParams)
      next.delete('itemId')
      setSearchParams(next, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  const openNew = () => {
    setForm(EMPTY_FORM)
    setEditingId(null)
    setIsOpen(true)
  }

  const openEdit = (item: OggettoArma) => {
    setForm({
      nome: item.nome,
      tipo: item.tipo,
      rarita: item.rarita ?? '',
      descrizione: item.descrizione ?? '',
      danno: item.danno ?? '',
      pesoArma: item.pesoArma ?? 'leggera',
      tipoDanno: item.tipoDanno ?? 'tagliente',
      elemento: item.elemento ?? '',
      bonusCa: item.bonusCa ?? '',
      tipoArmatura: item.tipoArmatura ?? 'leggera',
      pgIds: [...(item.pgIds ?? [])],
      foto: item.foto ?? '',
    })
    setEditingId(item.id)
    setIsOpen(true)
  }

  const close = () => setIsOpen(false)

  const togglePg = (id: string) => {
    setForm((s) => ({
      ...s,
      pgIds: s.pgIds.includes(id) ? s.pgIds.filter((p) => p !== id) : [...s.pgIds, id],
    }))
  }

  const handlePhoto = async (file: File | undefined) => {
    if (!file) return
    const dataUrl = await fileToDataUrl(file)
    setForm((s) => ({ ...s, foto: dataUrl }))
  }

  // Mantiene sincronizzati gli inventari dei pg coinvolti quando un oggetto viene
  // assegnato, riassegnato a più/meno personaggi, rinominato o rimosso.
  const syncInventario = (
    oldPgIds: string[],
    oldNome: string | undefined,
    newPgIds: string[],
    newNome: string,
  ) => {
    const stillAssigned = oldPgIds.filter((id) => newPgIds.includes(id))
    const removed = oldPgIds.filter((id) => !newPgIds.includes(id))
    const added = newPgIds.filter((id) => !oldPgIds.includes(id))

    if (oldNome !== undefined && oldNome !== newNome) {
      stillAssigned.forEach((pgId) => {
        const pg = pgs.find((p) => p.id === pgId)
        if (pg) {
          const filtered = pg.inventario.filter((i) => i !== oldNome)
          updatePg(pgId, { inventario: [...filtered, newNome] })
        }
      })
    }

    removed.forEach((pgId) => {
      const pg = pgs.find((p) => p.id === pgId)
      if (pg && oldNome !== undefined) {
        updatePg(pgId, { inventario: pg.inventario.filter((i) => i !== oldNome) })
      }
    })

    added.forEach((pgId) => {
      const pg = pgs.find((p) => p.id === pgId)
      if (pg && !pg.inventario.includes(newNome)) {
        updatePg(pgId, { inventario: [...pg.inventario, newNome] })
      }
    })
  }

  const handleDelete = (id: string) => {
    const item = items.find((i) => i.id === id)
    remove(id)
    setDetailId((cur) => (cur === id ? null : cur))
    item?.pgIds?.forEach((pgId) => {
      const pg = pgs.find((p) => p.id === pgId)
      if (pg) {
        updatePg(pgId, { inventario: pg.inventario.filter((i) => i !== item.nome) })
      }
    })
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const previous = editingId ? (items.find((i) => i.id === editingId) ?? null) : null

    if (editingId) {
      update(editingId, form as unknown as Partial<OggettoArma>)
    } else {
      add(form as unknown as Omit<OggettoArma, 'id' | 'dataCreazione' | 'dataAggiornamento'>)
    }

    syncInventario(previous?.pgIds ?? [], previous?.nome, form.pgIds, form.nome)

    setIsOpen(false)
  }

  return (
    <div className="p-8">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-amber-100">Oggetti e Armi</h1>
          <p className="mt-1 text-sm text-amber-100/50">
            Equipaggiamento, tesori e oggetti magici del party.
          </p>
        </div>
        <button
          onClick={openNew}
          className="flex shrink-0 items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500"
        >
          <Plus className="h-4 w-4" />
          Nuovo oggetto
        </button>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-xl border border-dashed border-amber-900/40 bg-amber-900/5 px-6 py-14 text-center">
          <p className="font-medium text-amber-100/70">Nessun oggetto ancora</p>
          <p className="mt-1 text-sm text-amber-100/40">Aggiungi la prima arma o il primo oggetto.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sorted.map((item) => (
            <div
              key={item.id}
              onClick={() => setDetailId(item.id)}
              className="group relative cursor-pointer rounded-xl border border-amber-900/30 bg-[#1b1712] p-4 hover:border-amber-700/50"
            >
              <div className="absolute right-3 top-3 hidden gap-1 group-hover:flex">
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    openEdit(item)
                  }}
                  className="rounded-md p-1.5 text-amber-100/50 hover:bg-amber-900/30 hover:text-amber-100"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handleDelete(item.id)
                  }}
                  className="rounded-md p-1.5 text-amber-100/50 hover:bg-red-900/40 hover:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mb-2 flex items-center gap-2">
                <h3 className="font-medium text-amber-100">{item.nome}</h3>
                <span className="rounded-full bg-amber-900/30 px-2 py-0.5 text-[11px] text-amber-200/70">
                  {TIPO_LABEL[item.tipo]}
                </span>
              </div>

              {item.tipo === 'arma' && (item.danno || item.tipoDanno) && (
                <p className="mb-1 text-xs text-amber-400/70">
                  {[
                    item.danno,
                    item.pesoArma && `arma ${item.pesoArma}`,
                    item.tipoDanno &&
                      (item.tipoDanno === 'elementale' && item.elemento
                        ? `elementale (${item.elemento})`
                        : TIPO_DANNO_LABEL[item.tipoDanno]),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}

              {item.tipo === 'armatura' && (item.bonusCa || item.tipoArmatura) && (
                <p className="mb-1 text-xs text-amber-400/70">
                  {[item.bonusCa && `CA +${item.bonusCa}`, item.tipoArmatura && `armatura ${item.tipoArmatura}`]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}

              {item.rarita && <p className="mb-1 text-xs text-amber-100/40">{item.rarita}</p>}

              {item.descrizione && (
                <p className="line-clamp-2 text-sm text-amber-100/60">{item.descrizione}</p>
              )}

              {item.pgIds?.length > 0 && (
                <p className="mt-2 text-xs text-amber-100/40">
                  Assegnato a{' '}
                  <span className="text-amber-300">
                    {item.pgIds.map((id) => pgName(id)).filter(Boolean).join(', ')}
                  </span>
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {isOpen && (
        <Modal title={editingId ? `Modifica: ${form.nome || 'oggetto'}` : 'Nuovo oggetto'} onClose={close}>
          <form onSubmit={handleSubmit} className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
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

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Tipo
              </label>
              <select
                value={form.tipo}
                onChange={(e) => setForm((s) => ({ ...s, tipo: e.target.value as TipoOggetto }))}
                className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
              >
                <option value="oggetto">Oggetto</option>
                <option value="arma">Arma</option>
                <option value="armatura">Armatura</option>
                <option value="consumabile">Consumabile</option>
              </select>
            </div>

            <Field
              label="Rarità"
              value={form.rarita}
              onChange={(v) => setForm((s) => ({ ...s, rarita: v }))}
              placeholder="Comune, raro, leggendario..."
            />

            <div>
              <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Assegna a
              </h4>
              {pgs.length === 0 ? (
                <p className="text-sm text-amber-100/40">
                  Non hai ancora creato nessun pg da poter selezionare.
                </p>
              ) : (
                <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-amber-900/30 p-2">
                  {pgs.map((pg) => (
                    <label
                      key={pg.id}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm text-amber-100/80 hover:bg-amber-900/20"
                    >
                      <input
                        type="checkbox"
                        checked={form.pgIds.includes(pg.id)}
                        onChange={() => togglePg(pg.id)}
                        className="accent-amber-600"
                      />
                      {pg.nome}
                    </label>
                  ))}
                </div>
              )}
              {form.pgIds.length > 0 && (
                <p className="mt-1 text-xs text-amber-100/40">
                  Verrà aggiunto automaticamente all'inventario dei personaggi selezionati.
                </p>
              )}
            </div>

            {form.tipo === 'arma' && (
              <div className="space-y-4 rounded-lg border border-amber-900/30 p-3">
                <p className="text-xs font-medium uppercase tracking-wide text-amber-100/50">
                  Dettagli arma
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <Field
                    label="Danno"
                    value={form.danno}
                    onChange={(v) => setForm((s) => ({ ...s, danno: v }))}
                    placeholder="Es. 1d8 tagliente"
                  />
                  <div>
                    <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                      Tipo di arma
                    </label>
                    <select
                      value={form.pesoArma}
                      onChange={(e) =>
                        setForm((s) => ({ ...s, pesoArma: e.target.value as PesoArma }))
                      }
                      className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
                    >
                      <option value="leggera">Leggera</option>
                      <option value="pesante">Pesante</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                      Tipo di danno
                    </label>
                    <select
                      value={form.tipoDanno}
                      onChange={(e) =>
                        setForm((s) => ({ ...s, tipoDanno: e.target.value as TipoDanno }))
                      }
                      className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
                    >
                      <option value="tagliente">Tagliente</option>
                      <option value="contundente">Contundente</option>
                      <option value="perforante">Perforante</option>
                      <option value="elementale">Elementale</option>
                    </select>
                  </div>
                  {form.tipoDanno === 'elementale' && (
                    <Field
                      label="Elemento"
                      value={form.elemento}
                      onChange={(v) => setForm((s) => ({ ...s, elemento: v }))}
                      placeholder="Fuoco, gelo, fulmine..."
                    />
                  )}
                </div>
              </div>
            )}

            {form.tipo === 'armatura' && (
              <div className="grid grid-cols-2 gap-3 rounded-lg border border-amber-900/30 p-3">
                <div className="col-span-2">
                  <p className="mb-3 text-xs font-medium uppercase tracking-wide text-amber-100/50">
                    Dettagli armatura
                  </p>
                </div>
                <Field
                  label="Bonus CA"
                  value={form.bonusCa}
                  onChange={(v) => setForm((s) => ({ ...s, bonusCa: v }))}
                  placeholder="Es. +2"
                />
                <div>
                  <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                    Tipo di armatura
                  </label>
                  <select
                    value={form.tipoArmatura}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, tipoArmatura: e.target.value as TipoArmatura }))
                    }
                    className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
                  >
                    <option value="leggera">Leggera</option>
                    <option value="media">Media</option>
                    <option value="pesante">Pesante</option>
                  </select>
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                {form.tipo === 'oggetto' || form.tipo === 'consumabile'
                  ? 'Cosa fa'
                  : 'Descrizione / effetti aggiuntivi'}
              </label>
              <textarea
                required={form.tipo === 'oggetto' || form.tipo === 'consumabile'}
                rows={4}
                value={form.descrizione}
                onChange={(e) => setForm((s) => ({ ...s, descrizione: e.target.value }))}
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
          <div className="space-y-4">
            {detailItem.foto && (
              <div className="flex justify-center">
                <PresentableAvatar src={detailItem.foto} nome={detailItem.nome} size={140} />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-amber-900/30 px-2 py-0.5 text-[11px] text-amber-200/70">
                {TIPO_LABEL[detailItem.tipo]}
              </span>
              {detailItem.rarita && (
                <span className="text-xs text-amber-100/40">{detailItem.rarita}</span>
              )}
            </div>

            {detailItem.pgIds?.length > 0 && (
              <div>
                <p className="mb-1 text-xs uppercase tracking-wide text-amber-100/40">Assegnato a</p>
                <div className="flex flex-wrap gap-1.5">
                  {detailItem.pgIds.map((id) => {
                    const nome = pgName(id)
                    if (!nome) return null
                    return (
                      <button
                        key={id}
                        onClick={() => navigate(`/personaggi?tab=pg&pgId=${id}`)}
                        className="rounded-full bg-amber-900/30 px-2.5 py-1 text-xs text-amber-300 hover:bg-amber-900/50"
                      >
                        {nome}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {detailItem.tipo === 'arma' && (
              <div className="grid grid-cols-3 gap-2">
                <StatPill label="Danno" value={detailItem.danno} />
                <StatPill label="Peso" value={detailItem.pesoArma} />
                <StatPill
                  label="Tipo danno"
                  value={
                    detailItem.tipoDanno === 'elementale' && detailItem.elemento
                      ? `Elementale (${detailItem.elemento})`
                      : detailItem.tipoDanno
                        ? TIPO_DANNO_LABEL[detailItem.tipoDanno]
                        : undefined
                  }
                />
              </div>
            )}

            {detailItem.tipo === 'armatura' && (
              <div className="grid grid-cols-2 gap-2">
                <StatPill label="Bonus CA" value={detailItem.bonusCa ? `+${detailItem.bonusCa}` : undefined} />
                <StatPill label="Tipo armatura" value={detailItem.tipoArmatura} />
              </div>
            )}

            {detailItem.descrizione && (
              <DetailBlock
                label={
                  detailItem.tipo === 'oggetto' || detailItem.tipo === 'consumabile'
                    ? 'Cosa fa'
                    : 'Descrizione / effetti aggiuntivi'
                }
                value={detailItem.descrizione}
              />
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

function StatPill({ label, value }: { label: string; value?: string }) {
  return (
    <div className="rounded-lg border border-amber-900/30 bg-[#14110f] p-2 text-center">
      <p className="text-[10px] uppercase text-amber-100/40">{label}</p>
      <p className="text-sm font-medium text-amber-100">{value || '—'}</p>
    </div>
  )
}
