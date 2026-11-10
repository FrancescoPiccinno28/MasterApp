import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { ChevronRight, Folder, FolderPlus, Plus, Pencil, Trash2, X } from 'lucide-react'
import Modal from '../components/Modal'
import { useCollection } from '../store/useCollection'
import { STORAGE_KEYS } from '../store/keys'
import type { GruppoIncontri, Incontro, IncontroMostro, Mostro } from '../types'

// Riga di selezione nel form: `quantita` resta una stringa mentre si
// scrive (così il campo può anche stare vuoto momentaneamente), convertita
// in numero solo al salvataggio.
interface MostroRigaForm {
  mostroId: string
  quantita: string
}

const EMPTY_FORM = {
  nome: '',
  righe: [] as MostroRigaForm[],
}

type IncontroFormState = typeof EMPTY_FORM

const EMPTY_GRUPPO_FORM = { nome: '' }
type GruppoFormState = typeof EMPTY_GRUPPO_FORM

function riepilogoMostri(voci: IncontroMostro[], mostri: Mostro[]) {
  if (voci.length === 0) return 'Nessun mostro selezionato'
  return voci
    .map((v) => {
      const mostro = mostri.find((m) => m.id === v.mostroId)
      return `${v.quantita}x ${mostro?.nome ?? 'Mostro eliminato'}`
    })
    .join(', ')
}

/**
 * Incontri pre-preparati: un nome e un elenco di mostri (tipo + quantità)
 * presi dalla sezione Mostri di Map Mode. Pensati per essere richiamati da
 * lì con un click, per far apparire di colpo tutti i loro token sulla
 * mappa e nel combattimento, pronti per l'iniziativa — invece di
 * aggiungerli uno a uno ogni volta.
 *
 * Gli incontri possono essere organizzati in gruppi (cartelle) per tenere
 * insieme quelli vicini a livello tematico o narrativo, con lo stesso
 * meccanismo delle cartelle di mappe in Map Mode.
 */
export default function IncontriPage() {
  const { items, add, update, remove } = useCollection<Incontro>(STORAGE_KEYS.incontri)
  const { items: mostri } = useCollection<Mostro>(STORAGE_KEYS.mostri)
  const { items: gruppi, add: addGruppo, remove: removeGruppo } = useCollection<GruppoIncontri>(
    STORAGE_KEYS.gruppiIncontri,
  )

  const [isOpen, setIsOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [form, setForm] = useState<IncontroFormState>(EMPTY_FORM)

  const [currentGroupId, setCurrentGroupId] = useState<string | null>(null)
  const [isNewGroupOpen, setIsNewGroupOpen] = useState(false)
  const [groupForm, setGroupForm] = useState<GruppoFormState>(EMPTY_GRUPPO_FORM)

  const sorted = useMemo(
    () => [...items].sort((a, b) => b.dataAggiornamento.localeCompare(a.dataAggiornamento)),
    [items],
  )

  const detailItem = detailId ? (sorted.find((i) => i.id === detailId) ?? null) : null

  // --- gruppi (cartelle di incontri) ---

  const getBreadcrumbChain = (groupId: string | null): GruppoIncontri[] => {
    const chain: GruppoIncontri[] = []
    let current = groupId ? gruppi.find((g) => g.id === groupId) : undefined
    while (current) {
      chain.unshift(current)
      current = current.parentId ? gruppi.find((g) => g.id === current!.parentId) : undefined
    }
    return chain
  }

  const collectDescendantGroupIds = (groupId: string): string[] => {
    const children = gruppi.filter((g) => g.parentId === groupId)
    return children.reduce<string[]>((acc, c) => [...acc, c.id, ...collectDescendantGroupIds(c.id)], [])
  }

  const openNewGroup = () => {
    setGroupForm(EMPTY_GRUPPO_FORM)
    setIsNewGroupOpen(true)
  }

  const handleSubmitGroup = (e: FormEvent) => {
    e.preventDefault()
    if (!groupForm.nome.trim()) return
    addGruppo({ nome: groupForm.nome, parentId: currentGroupId ?? undefined })
    setIsNewGroupOpen(false)
  }

  const handleDeleteGroup = (groupId: string) => {
    const allIds = [groupId, ...collectDescendantGroupIds(groupId)]
    items.filter((i) => i.gruppoId && allIds.includes(i.gruppoId)).forEach((i) => handleDelete(i.id))
    allIds.forEach((id) => removeGruppo(id))
    setCurrentGroupId((cur) => (cur && allIds.includes(cur) ? null : cur))
  }

  // --- incontri ---

  const openNew = () => {
    setForm({ nome: '', righe: mostri.length > 0 ? [{ mostroId: mostri[0].id, quantita: '1' }] : [] })
    setEditingId(null)
    setIsOpen(true)
  }

  const openEdit = (item: Incontro) => {
    setForm({
      nome: item.nome,
      righe: item.mostri.map((v) => ({ mostroId: v.mostroId, quantita: String(v.quantita) })),
    })
    setEditingId(item.id)
    setIsOpen(true)
  }

  const close = () => setIsOpen(false)

  const handleDelete = (id: string) => {
    remove(id)
    setDetailId((cur) => (cur === id ? null : cur))
  }

  const addRiga = () => {
    setForm((s) => ({
      ...s,
      righe: [...s.righe, { mostroId: mostri[0]?.id ?? '', quantita: '1' }],
    }))
  }

  const removeRiga = (index: number) => {
    setForm((s) => ({ ...s, righe: s.righe.filter((_, i) => i !== index) }))
  }

  const updateRiga = (index: number, patch: Partial<MostroRigaForm>) => {
    setForm((s) => ({
      ...s,
      righe: s.righe.map((r, i) => (i === index ? { ...r, ...patch } : r)),
    }))
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const mostriIncontro: IncontroMostro[] = form.righe
      .map((r) => ({ mostroId: r.mostroId, quantita: Math.max(0, Number(r.quantita) || 0) }))
      .filter((r) => r.mostroId && r.quantita > 0)
    if (editingId) {
      update(editingId, { nome: form.nome, mostri: mostriIncontro })
    } else {
      add({
        nome: form.nome,
        mostri: mostriIncontro,
        gruppoId: currentGroupId ?? undefined,
      })
    }
    setIsOpen(false)
  }

  const subGroups = gruppi.filter((g) => (g.parentId ?? null) === currentGroupId)
  const incontriHere = sorted.filter((i) => (i.gruppoId ?? null) === currentGroupId)
  const breadcrumb = getBreadcrumbChain(currentGroupId)

  return (
    <div className="p-8">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-amber-100">Incontri</h1>
          <p className="mt-1 text-sm text-amber-100/50">
            Gruppi di mostri pre-preparati, da richiamare in Map Mode per allestire un combattimento in un
            click. Organizzali in cartelle per temi o zone.
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            onClick={openNewGroup}
            className="flex items-center gap-2 rounded-lg border border-amber-900/40 px-4 py-2 text-sm text-amber-100/80 hover:bg-amber-900/20"
          >
            <FolderPlus className="h-4 w-4" />
            Nuovo gruppo
          </button>
          <button
            onClick={openNew}
            className="flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500"
          >
            <Plus className="h-4 w-4" />
            Nuovo incontro
          </button>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-1 text-sm">
        <button
          onClick={() => setCurrentGroupId(null)}
          className={
            currentGroupId === null ? 'font-medium text-amber-200' : 'text-amber-100/50 hover:text-amber-200'
          }
        >
          Root
        </button>
        {breadcrumb.map((g) => (
          <span key={g.id} className="flex items-center gap-1">
            <ChevronRight className="h-3.5 w-3.5 text-amber-100/30" />
            <button
              onClick={() => setCurrentGroupId(g.id)}
              className={
                g.id === currentGroupId ? 'font-medium text-amber-200' : 'text-amber-100/50 hover:text-amber-200'
              }
            >
              {g.nome}
            </button>
          </span>
        ))}
      </div>

      {subGroups.length === 0 && incontriHere.length === 0 ? (
        <div className="rounded-xl border border-dashed border-amber-900/40 bg-amber-900/5 px-6 py-14 text-center">
          <p className="font-medium text-amber-100/70">Nessun incontro qui</p>
          <p className="mt-1 text-sm text-amber-100/40">
            Crea un gruppo per organizzare gli incontri oppure prepara il primo scegliendo i mostri e le
            quantità.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subGroups.map((g) => (
            <GroupCard key={g.id} gruppo={g} onOpen={() => setCurrentGroupId(g.id)} onDelete={() => handleDeleteGroup(g.id)} />
          ))}
          {incontriHere.map((item) => (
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
              <h3 className="mb-1 pr-12 font-medium text-amber-100">{item.nome}</h3>
              <p className="line-clamp-3 text-sm text-amber-100/60">{riepilogoMostri(item.mostri, mostri)}</p>
            </div>
          ))}
        </div>
      )}

      {isNewGroupOpen && (
        <Modal title="Nuovo gruppo" onClose={() => setIsNewGroupOpen(false)}>
          <form onSubmit={handleSubmitGroup} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Nome del gruppo
              </label>
              <input
                required
                type="text"
                value={groupForm.nome}
                onChange={(e) => setGroupForm({ nome: e.target.value })}
                placeholder="Es. Accampamento goblin, Atto 2..."
                className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
              />
            </div>
            <div className="flex justify-end gap-2 border-t border-amber-900/30 pt-4">
              <button
                type="button"
                onClick={() => setIsNewGroupOpen(false)}
                className="rounded-lg px-4 py-2 text-sm text-amber-100/60 hover:bg-amber-900/20"
              >
                Annulla
              </button>
              <button
                type="submit"
                className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500"
              >
                Crea
              </button>
            </div>
          </form>
        </Modal>
      )}

      {isOpen && (
        <Modal title={editingId ? `Modifica: ${form.nome || 'incontro'}` : 'Nuovo incontro'} onClose={close}>
          <form onSubmit={handleSubmit} className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Nome
              </label>
              <input
                required
                type="text"
                value={form.nome}
                onChange={(e) => setForm((s) => ({ ...s, nome: e.target.value }))}
                placeholder="Es. Imboscata goblin"
                className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <h4 className="text-xs font-medium uppercase tracking-wide text-amber-100/50">Mostri</h4>
                <button
                  type="button"
                  onClick={addRiga}
                  disabled={mostri.length === 0}
                  className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-amber-100/70 hover:bg-amber-900/20 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Aggiungi mostro
                </button>
              </div>

              {mostri.length === 0 ? (
                <p className="text-sm text-amber-100/40">
                  Non hai ancora creato nessun mostro: creane uno nella sezione Mostri di Map Mode prima di
                  preparare un incontro.
                </p>
              ) : form.righe.length === 0 ? (
                <p className="text-sm text-amber-100/40">Nessun mostro selezionato ancora.</p>
              ) : (
                <div className="space-y-2">
                  {form.righe.map((riga, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <select
                        value={riga.mostroId}
                        onChange={(e) => updateRiga(index, { mostroId: e.target.value })}
                        className="flex-1 rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
                      >
                        {mostri.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.nome}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={1}
                        value={riga.quantita}
                        onChange={(e) => updateRiga(index, { quantita: e.target.value })}
                        className="w-20 rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-center text-sm text-amber-100 outline-none focus:border-amber-600"
                      />
                      <button
                        type="button"
                        onClick={() => removeRiga(index)}
                        title="Rimuovi"
                        className="rounded-md p-2 text-amber-100/50 hover:bg-red-900/30 hover:text-red-300"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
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
        <Modal title={detailItem.nome} onClose={() => setDetailId(null)}>
          <div className="max-h-[70vh] space-y-2 overflow-y-auto pr-1">
            {detailItem.mostri.length === 0 ? (
              <p className="text-sm text-amber-100/40">Nessun mostro in questo incontro.</p>
            ) : (
              detailItem.mostri.map((v, i) => {
                const mostro = mostri.find((m) => m.id === v.mostroId)
                return (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-lg border border-amber-900/30 bg-[#14110f] px-3 py-2 text-sm"
                  >
                    <span className="text-amber-100/80">{mostro?.nome ?? 'Mostro eliminato'}</span>
                    <span className="text-amber-100/50">x{v.quantita}</span>
                  </div>
                )
              })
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

function GroupCard({
  gruppo,
  onOpen,
  onDelete,
}: {
  gruppo: GruppoIncontri
  onOpen: () => void
  onDelete: () => void
}) {
  return (
    <div
      onClick={onOpen}
      className="group relative flex min-h-[104px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-amber-900/30 bg-[#1b1712] p-4 hover:border-amber-700/50"
    >
      <button
        onClick={(e) => {
          e.stopPropagation()
          onDelete()
        }}
        className="absolute right-3 top-3 hidden rounded-md p-1.5 text-amber-100/50 hover:bg-red-900/40 hover:text-red-300 group-hover:block"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
      <Folder className="h-9 w-9 text-amber-600/70" />
      <span className="w-full truncate text-center text-sm font-medium text-amber-100">{gruppo.nome}</span>
    </div>
  )
}
