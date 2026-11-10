import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Plus, Link2, Loader2 } from 'lucide-react'
import Modal from '../components/Modal'
import Avatar from '../components/Avatar'
import PresentableAvatar from '../components/PresentableAvatar'
import CharacterCard from '../components/CharacterCard'
import { useCollection } from '../store/useCollection'
import { STORAGE_KEYS } from '../store/keys'
import { fileToStoredFotoId } from '../utils/file'
import { saveImage } from '../store/imageStore'
import { STAT_FIELDS, EMPTY_STATS } from '../constants/stats'
import { TAGLIA_OPTIONS } from '../constants/mapSizes'
import { importaMostroDaUrl } from '../utils/importaMostro'
import type { Mostro } from '../types'

const EMPTY_FORM = {
  nome: '',
  foto: '',
  fotoId: '',
  taglia: 'Media' as Mostro['taglia'],
  tipo: '',
  allineamento: '',
  ca: '',
  hp: '',
  velocita: '',
  statistiche: EMPTY_STATS,
  tiriSalvezza: '',
  abilita: '',
  vulnerabilita: '',
  resistenze: '',
  immunitaDanno: '',
  immunitaCondizione: '',
  sensi: '',
  linguaggi: '',
  sfida: '',
  tratti: '',
  azioni: '',
  reazioni: '',
  azioniLeggendarie: '',
  descrizione: '',
}

type MostroFormState = typeof EMPTY_FORM

/**
 * Gestione dei mostri: pensata per essere incorporata nella sezione
 * generale Mappe (tab "Mostri"), da cui poi si trascinano sulla mappa. Ogni
 * mostro ha una card come i pg (foto + nome) e una scheda completa in
 * stile Manuale dei Mostri (taglia, CA, HP, velocità, caratteristiche,
 * vulnerabilità/resistenze/immunità, tratti, azioni...).
 */
export default function MostriPage() {
  const { items, add, update, remove } = useCollection<Mostro>(STORAGE_KEYS.mostri)

  const [isOpen, setIsOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [form, setForm] = useState<MostroFormState>(EMPTY_FORM)

  const sorted = useMemo(
    () => [...items].sort((a, b) => b.dataAggiornamento.localeCompare(a.dataAggiornamento)),
    [items],
  )

  const detailItem = detailId ? (sorted.find((i) => i.id === detailId) ?? null) : null

  const openNew = () => {
    setForm(EMPTY_FORM)
    setEditingId(null)
    setImportUrl('')
    setImportError(null)
    setImportAvvisi([])
    setIsOpen(true)
  }

  const openEdit = (item: Mostro) => {
    setForm({
      nome: item.nome,
      foto: item.foto ?? '',
      fotoId: item.fotoId ?? '',
      taglia: item.taglia ?? 'Media',
      tipo: item.tipo ?? '',
      allineamento: item.allineamento ?? '',
      ca: item.ca ?? '',
      hp: item.hp ?? '',
      velocita: item.velocita ?? '',
      statistiche: { ...EMPTY_STATS, ...item.statistiche },
      tiriSalvezza: item.tiriSalvezza ?? '',
      abilita: item.abilita ?? '',
      vulnerabilita: item.vulnerabilita ?? '',
      resistenze: item.resistenze ?? '',
      immunitaDanno: item.immunitaDanno ?? '',
      immunitaCondizione: item.immunitaCondizione ?? '',
      sensi: item.sensi ?? '',
      linguaggi: item.linguaggi ?? '',
      sfida: item.sfida ?? '',
      tratti: item.tratti ?? '',
      azioni: item.azioni ?? '',
      reazioni: item.reazioni ?? '',
      azioniLeggendarie: item.azioniLeggendarie ?? '',
      descrizione: item.descrizione ?? '',
    })
    setEditingId(item.id)
    setImportUrl('')
    setImportError(null)
    setImportAvvisi([])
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

  const [importUrl, setImportUrl] = useState('')
  const [importing, setImporting] = useState(false)
  const [importError, setImportError] = useState<string | null>(null)
  const [importAvvisi, setImportAvvisi] = useState<string[]>([])

  const handleImport = async () => {
    if (!importUrl.trim()) return
    setImporting(true)
    setImportError(null)
    setImportAvvisi([])
    try {
      const dati = await importaMostroDaUrl(importUrl.trim())
      let fotoImportata: string | undefined
      let fotoIdImportato: string | undefined
      if (dati.foto?.startsWith('data:')) {
        fotoIdImportato = crypto.randomUUID()
        await saveImage(fotoIdImportato, dati.foto)
      } else if (dati.foto) {
        fotoImportata = dati.foto
      }
      setForm((s) => ({
        ...s,
        nome: dati.nome || s.nome,
        foto: fotoImportata ?? (fotoIdImportato ? '' : s.foto),
        fotoId: fotoIdImportato ?? (fotoImportata ? '' : s.fotoId),
        taglia: (dati.taglia as Mostro['taglia']) || s.taglia,
        tipo: dati.tipo || s.tipo,
        allineamento: dati.allineamento || s.allineamento,
        ca: dati.ca || s.ca,
        hp: dati.hp || s.hp,
        velocita: dati.velocita || s.velocita,
        sfida: dati.sfida || s.sfida,
        statistiche: { ...s.statistiche, ...dati.statistiche },
        tiriSalvezza: dati.tiriSalvezza || s.tiriSalvezza,
        abilita: dati.abilita || s.abilita,
        vulnerabilita: dati.vulnerabilita || s.vulnerabilita,
        resistenze: dati.resistenze || s.resistenze,
        immunitaDanno: dati.immunitaDanno || s.immunitaDanno,
        immunitaCondizione: dati.immunitaCondizione || s.immunitaCondizione,
        sensi: dati.sensi || s.sensi,
        linguaggi: dati.linguaggi || s.linguaggi,
        tratti: dati.tratti || s.tratti,
        azioni: dati.azioni || s.azioni,
        reazioni: dati.reazioni || s.reazioni,
        azioniLeggendarie: dati.azioniLeggendarie || s.azioniLeggendarie,
      }))
      setImportAvvisi(dati.avvisi)
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Importazione non riuscita.')
    } finally {
      setImporting(false)
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (editingId) {
      update(editingId, form as unknown as Partial<Mostro>)
    } else {
      add(form as unknown as Omit<Mostro, 'id' | 'dataCreazione' | 'dataAggiornamento'>)
    }
    setIsOpen(false)
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-4">
        <p className="text-sm text-amber-100/50">
          Il tuo bestiario: crea i mostri una volta e trascinali su qualsiasi mappa.
        </p>
        <button
          onClick={openNew}
          className="flex shrink-0 items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500"
        >
          <Plus className="h-4 w-4" />
          Nuovo mostro
        </button>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-xl border border-dashed border-amber-900/40 bg-amber-900/5 px-6 py-14 text-center">
          <p className="font-medium text-amber-100/70">Nessun mostro ancora</p>
          <p className="mt-1 text-sm text-amber-100/40">Aggiungi il primo mostro del tuo bestiario.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {sorted.map((item) => (
            <CharacterCard
              key={item.id}
              nome={item.nome}
              foto={item.foto}
              fotoId={item.fotoId}
              badge={item.taglia}
              onClick={() => setDetailId(item.id)}
              onEdit={() => openEdit(item)}
              onDelete={() => handleDelete(item.id)}
            />
          ))}
        </div>
      )}

      {isOpen && (
        <Modal title={editingId ? `Modifica: ${form.nome || 'mostro'}` : 'Nuovo mostro'} onClose={close}>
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

            <div className="space-y-2 rounded-lg border border-amber-900/40 bg-amber-900/5 p-3">
              <label className="block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Importa da link (es. dungeonedraghi.it)
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  placeholder="https://..."
                  value={importUrl}
                  onChange={(e) => setImportUrl(e.target.value)}
                  className="flex-1 rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
                />
                <button
                  type="button"
                  onClick={handleImport}
                  disabled={importing || !importUrl.trim()}
                  className="flex shrink-0 items-center gap-2 rounded-lg bg-amber-600 px-3 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}
                  Importa
                </button>
              </div>
              <p className="text-xs text-amber-100/40">
                Legge in sola lettura la pagina indicata e precompila i campi sotto: controllali prima di salvare.
              </p>
              {importError && <p className="text-xs text-red-300">{importError}</p>}
              {importAvvisi.length > 0 && (
                <ul className="list-inside list-disc space-y-0.5 text-xs text-amber-300/80">
                  {importAvvisi.map((avviso, i) => (
                    <li key={i}>{avviso}</li>
                  ))}
                </ul>
              )}
            </div>

            <Field label="Nome" required value={form.nome} onChange={(v) => setForm((s) => ({ ...s, nome: v }))} />

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                  Taglia
                </label>
                <select
                  value={form.taglia}
                  onChange={(e) => setForm((s) => ({ ...s, taglia: e.target.value as Mostro['taglia'] }))}
                  className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
                >
                  {TAGLIA_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <Field
                label="Tipo"
                value={form.tipo}
                onChange={(v) => setForm((s) => ({ ...s, tipo: v }))}
                placeholder="Umanoide, non morto..."
              />
              <Field
                label="Allineamento"
                value={form.allineamento}
                onChange={(v) => setForm((s) => ({ ...s, allineamento: v }))}
              />
            </div>

            <div className="grid grid-cols-4 gap-3">
              <Field label="CA" value={form.ca} onChange={(v) => setForm((s) => ({ ...s, ca: v }))} />
              <Field label="Punti ferita" value={form.hp} onChange={(v) => setForm((s) => ({ ...s, hp: v }))} />
              <Field
                label="Velocità"
                value={form.velocita}
                onChange={(v) => setForm((s) => ({ ...s, velocita: v }))}
              />
              <Field label="Sfida" value={form.sfida} onChange={(v) => setForm((s) => ({ ...s, sfida: v }))} />
            </div>

            <div>
              <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Caratteristiche
              </h4>
              <div className="grid grid-cols-3 gap-3">
                {STAT_FIELDS.map(({ key, label }) => (
                  <Field
                    key={key}
                    label={label}
                    value={form.statistiche[key]}
                    onChange={(v) => setForm((s) => ({ ...s, statistiche: { ...s.statistiche, [key]: v } }))}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Tiri salvezza"
                value={form.tiriSalvezza}
                onChange={(v) => setForm((s) => ({ ...s, tiriSalvezza: v }))}
              />
              <Field label="Abilità" value={form.abilita} onChange={(v) => setForm((s) => ({ ...s, abilita: v }))} />
              <Field
                label="Vulnerabilità"
                value={form.vulnerabilita}
                onChange={(v) => setForm((s) => ({ ...s, vulnerabilita: v }))}
              />
              <Field
                label="Resistenze"
                value={form.resistenze}
                onChange={(v) => setForm((s) => ({ ...s, resistenze: v }))}
              />
              <Field
                label="Immunità al danno"
                value={form.immunitaDanno}
                onChange={(v) => setForm((s) => ({ ...s, immunitaDanno: v }))}
              />
              <Field
                label="Immunità a condizioni"
                value={form.immunitaCondizione}
                onChange={(v) => setForm((s) => ({ ...s, immunitaCondizione: v }))}
              />
              <Field label="Sensi" value={form.sensi} onChange={(v) => setForm((s) => ({ ...s, sensi: v }))} />
              <Field
                label="Linguaggi"
                value={form.linguaggi}
                onChange={(v) => setForm((s) => ({ ...s, linguaggi: v }))}
              />
            </div>

            <TextArea label="Tratti" value={form.tratti} onChange={(v) => setForm((s) => ({ ...s, tratti: v }))} />
            <TextArea label="Azioni" value={form.azioni} onChange={(v) => setForm((s) => ({ ...s, azioni: v }))} />
            <TextArea
              label="Reazioni"
              value={form.reazioni}
              onChange={(v) => setForm((s) => ({ ...s, reazioni: v }))}
            />
            <TextArea
              label="Azioni leggendarie"
              value={form.azioniLeggendarie}
              onChange={(v) => setForm((s) => ({ ...s, azioniLeggendarie: v }))}
            />
            <TextArea
              label="Descrizione"
              value={form.descrizione}
              onChange={(v) => setForm((s) => ({ ...s, descrizione: v }))}
            />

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
                  {[detailItem.taglia, detailItem.tipo, detailItem.allineamento].filter(Boolean).join(' · ')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2">
              <StatPill label="CA" value={detailItem.ca} />
              <StatPill label="Hp" value={detailItem.hp} />
              <StatPill label="Velocità" value={detailItem.velocita} />
              <StatPill label="Sfida" value={detailItem.sfida} />
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {STAT_FIELDS.map(({ key, short }) => (
                <div key={key} className="rounded-lg border border-amber-900/30 bg-[#14110f] p-2 text-center">
                  <p className="text-[10px] uppercase text-amber-100/40">{short}</p>
                  <p className="text-sm font-medium text-amber-100">{detailItem.statistiche[key] || '—'}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <StatPill label="Tiri salvezza" value={detailItem.tiriSalvezza} />
              <StatPill label="Abilità" value={detailItem.abilita} />
              <StatPill label="Vulnerabilità" value={detailItem.vulnerabilita} />
              <StatPill label="Resistenze" value={detailItem.resistenze} />
              <StatPill label="Immunità al danno" value={detailItem.immunitaDanno} />
              <StatPill label="Immunità a condizioni" value={detailItem.immunitaCondizione} />
              <StatPill label="Sensi" value={detailItem.sensi} />
              <StatPill label="Linguaggi" value={detailItem.linguaggi} />
            </div>

            {detailItem.tratti && <DetailBlock label="Tratti" value={detailItem.tratti} />}
            {detailItem.azioni && <DetailBlock label="Azioni" value={detailItem.azioni} />}
            {detailItem.reazioni && <DetailBlock label="Reazioni" value={detailItem.reazioni} />}
            {detailItem.azioniLeggendarie && (
              <DetailBlock label="Azioni leggendarie" value={detailItem.azioniLeggendarie} />
            )}
            {detailItem.descrizione && <DetailBlock label="Descrizione" value={detailItem.descrizione} />}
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
      <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">{label}</label>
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

function TextArea({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">{label}</label>
      <textarea
        rows={3}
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
