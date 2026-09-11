import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import type { BaseEntity } from '../types'
import { useCollection } from '../store/useCollection'
import Modal from './Modal'

export interface FieldConfig {
  key: string
  label: string
  type: 'text' | 'textarea' | 'select'
  options?: { value: string; label: string }[]
  placeholder?: string
  required?: boolean
}

export interface FilterConfig<T> {
  key: string
  label: string
  predicate: (item: T) => boolean
  emptyTitle?: string
  emptyDescription?: string
}

export interface CardHelpers {
  onEdit: () => void
  onDelete: () => void
  onOpenDetail: () => void
}

interface CrudPageProps<T extends BaseEntity> {
  title: string
  description: string
  storageKey: string
  fields: FieldConfig[]
  newLabel: string
  emptyTitle: string
  emptyDescription: string
  renderCard: (item: T, helpers: CardHelpers) => ReactNode
  renderDetail?: (item: T) => ReactNode
  detailTitle?: (item: T) => string
  defaultValues?: Record<string, string>
  filters?: FilterConfig<T>[]
  defaultFilterKey?: string
}

type FormState = Record<string, string>

export default function CrudPage<T extends BaseEntity>({
  title,
  description,
  storageKey,
  fields,
  newLabel,
  emptyTitle,
  emptyDescription,
  renderCard,
  renderDetail,
  detailTitle,
  defaultValues = {},
  filters,
  defaultFilterKey,
}: CrudPageProps<T>) {
  const { items, add, update, remove } = useCollection<T>(storageKey)
  const [isOpen, setIsOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(defaultValues)
  const [detailItem, setDetailItem] = useState<T | null>(null)
  const [activeFilter, setActiveFilter] = useState<string>(
    defaultFilterKey ?? filters?.[0]?.key ?? '__all__',
  )

  const isEditing = editingId !== null

  const openNew = () => {
    setForm(defaultValues)
    setEditingId(null)
    setIsOpen(true)
  }

  const openEdit = (item: T) => {
    const values: FormState = {}
    fields.forEach((f) => {
      values[f.key] = String((item as unknown as Record<string, unknown>)[f.key] ?? '')
    })
    setForm(values)
    setEditingId(item.id)
    setIsOpen(true)
  }

  const close = () => setIsOpen(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (isEditing && editingId) {
      update(editingId, form as unknown as Partial<T>)
    } else {
      add(form as unknown as Omit<T, 'id' | 'dataCreazione' | 'dataAggiornamento'>)
    }
    setIsOpen(false)
  }

  const handleDelete = (id: string) => {
    remove(id)
    setDetailItem((cur) => (cur && cur.id === id ? null : cur))
  }

  const sorted = useMemo(
    () => [...items].sort((a, b) => b.dataAggiornamento.localeCompare(a.dataAggiornamento)),
    [items],
  )

  const currentFilter = filters?.find((f) => f.key === activeFilter)
  const visible = currentFilter ? sorted.filter(currentFilter.predicate) : sorted
  const effectiveEmptyTitle = currentFilter?.emptyTitle ?? emptyTitle
  const effectiveEmptyDescription = currentFilter?.emptyDescription ?? emptyDescription

  return (
    <div className="p-8">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-amber-100">{title}</h1>
          <p className="mt-1 text-sm text-amber-100/50">{description}</p>
        </div>
        <button
          onClick={openNew}
          className="flex shrink-0 items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500"
        >
          <Plus className="h-4 w-4" />
          {newLabel}
        </button>
      </div>

      {filters && filters.length > 0 && (
        <div className="mb-6 flex w-fit gap-1 rounded-lg border border-amber-900/30 bg-[#1b1712] p-1">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setActiveFilter(f.key)}
              className={[
                'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors',
                activeFilter === f.key
                  ? 'bg-amber-600 font-medium text-[#1b1712]'
                  : 'text-amber-100/60 hover:text-amber-100',
              ].join(' ')}
            >
              {f.label}
              <span className="text-xs opacity-70">{sorted.filter(f.predicate).length}</span>
            </button>
          ))}
        </div>
      )}

      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-amber-900/40 bg-amber-900/5 px-6 py-14 text-center">
          <p className="text-amber-100/70 font-medium">{effectiveEmptyTitle}</p>
          <p className="mt-1 text-sm text-amber-100/40">{effectiveEmptyDescription}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((item) =>
            renderCard(item, {
              onEdit: () => openEdit(item),
              onDelete: () => handleDelete(item.id),
              onOpenDetail: () => setDetailItem(item),
            }),
          )}
        </div>
      )}

      {isOpen && (
        <Modal title={isEditing ? `Modifica: ${title}` : newLabel} onClose={close}>
          <form onSubmit={handleSubmit} className="space-y-4">
            {fields.map((f) => (
              <div key={f.key}>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                  {f.label}
                </label>
                {f.type === 'textarea' ? (
                  <textarea
                    required={f.required}
                    rows={4}
                    placeholder={f.placeholder}
                    value={form[f.key] ?? ''}
                    onChange={(e) => setForm((s) => ({ ...s, [f.key]: e.target.value }))}
                    className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
                  />
                ) : f.type === 'select' ? (
                  <select
                    required={f.required}
                    value={form[f.key] ?? ''}
                    onChange={(e) => setForm((s) => ({ ...s, [f.key]: e.target.value }))}
                    className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
                  >
                    <option value="" disabled>
                      Seleziona...
                    </option>
                    {f.options?.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    required={f.required}
                    type="text"
                    placeholder={f.placeholder}
                    value={form[f.key] ?? ''}
                    onChange={(e) => setForm((s) => ({ ...s, [f.key]: e.target.value }))}
                    className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
                  />
                )}
              </div>
            ))}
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

      {detailItem && renderDetail && (
        <Modal
          title={detailTitle ? detailTitle(detailItem) : title}
          onClose={() => setDetailItem(null)}
        >
          {renderDetail(detailItem)}
          <div className="mt-6 flex justify-end gap-2 border-t border-amber-900/30 pt-4">
            <button
              onClick={() => setDetailItem(null)}
              className="rounded-lg px-4 py-2 text-sm text-amber-100/60 hover:bg-amber-900/20"
            >
              Chiudi
            </button>
            <button
              onClick={() => {
                const item = detailItem
                setDetailItem(null)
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

export function CardShell({
  children,
  onEdit,
  onDelete,
  onClick,
}: {
  children: ReactNode
  onEdit: () => void
  onDelete: () => void
  onClick?: () => void
}) {
  return (
    <div
      className={[
        'group relative rounded-xl border border-amber-900/30 bg-[#1b1712] p-4 hover:border-amber-700/50',
        onClick ? 'cursor-pointer' : '',
      ].join(' ')}
      onClick={onClick}
    >
      <div className="absolute right-3 top-3 hidden gap-1 group-hover:flex">
        <button
          onClick={(e) => {
            e.stopPropagation()
            onEdit()
          }}
          className="rounded-md p-1.5 text-amber-100/50 hover:bg-amber-900/30 hover:text-amber-100"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation()
            onDelete()
          }}
          className="rounded-md p-1.5 text-amber-100/50 hover:bg-red-900/40 hover:text-red-300"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      {children}
    </div>
  )
}
