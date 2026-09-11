import CrudPage, { CardShell } from '../components/CrudPage'
import { STORAGE_KEYS } from '../store/keys'
import type { DiarioEntry } from '../types'

export default function DiarioPage() {
  const today = new Date().toISOString().slice(0, 10)
  return (
    <CrudPage<DiarioEntry>
      title="Diario"
      description="Il registro delle sessioni giocate."
      storageKey={STORAGE_KEYS.diario}
      newLabel="Nuova voce"
      emptyTitle="Il diario è vuoto"
      emptyDescription="Racconta cosa è successo nell'ultima sessione."
      defaultValues={{ titolo: '', data: today, contenuto: '' }}
      detailTitle={(item) => item.titolo}
      fields={[
        { key: 'titolo', label: 'Titolo', type: 'text', required: true },
        { key: 'data', label: 'Data sessione', type: 'text', placeholder: 'AAAA-MM-GG' },
        { key: 'contenuto', label: 'Cosa è successo', type: 'textarea', required: true },
      ]}
      renderCard={(item, { onEdit, onDelete, onOpenDetail }) => (
        <CardShell key={item.id} onEdit={onEdit} onDelete={onDelete} onClick={onOpenDetail}>
          <div className="mb-1 flex items-center justify-between">
            <h3 className="font-medium text-amber-100">{item.titolo}</h3>
            {item.data && <span className="text-xs text-amber-100/40">{item.data}</span>}
          </div>
          <p className="line-clamp-3 text-sm text-amber-100/60">{item.contenuto}</p>
        </CardShell>
      )}
      renderDetail={(item) => (
        <div className="space-y-3">
          {item.data && <p className="text-xs text-amber-100/40">{item.data}</p>}
          <p className="whitespace-pre-wrap text-sm text-amber-100/80">{item.contenuto}</p>
        </div>
      )}
    />
  )
}
