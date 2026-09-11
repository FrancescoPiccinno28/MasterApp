import CrudPage, { CardShell } from '../components/CrudPage'
import { STORAGE_KEYS } from '../store/keys'
import type { Appunto } from '../types'

function primaRiga(contenuto: string) {
  return contenuto.split('\n').find((riga) => riga.trim() !== '') ?? ''
}

export default function AppuntiPage() {
  return (
    <CrudPage<Appunto>
      title="Appunti"
      description="Note libere per la preparazione delle sessioni."
      storageKey={STORAGE_KEYS.appunti}
      newLabel="Nuovo appunto"
      emptyTitle="Nessun appunto ancora"
      emptyDescription="Aggiungi il primo appunto."
      defaultValues={{ titolo: '', contenuto: '' }}
      fields={[
        { key: 'titolo', label: 'Titolo', type: 'text', required: true },
        { key: 'contenuto', label: 'Contenuto', type: 'textarea', required: true },
      ]}
      renderCard={(item, { onEdit, onDelete, onOpenDetail }) => (
        <CardShell key={item.id} onEdit={onEdit} onDelete={onDelete} onClick={onOpenDetail}>
          <h3 className="mb-1 font-medium text-amber-100">{item.titolo}</h3>
          <p className="truncate text-sm text-amber-100/60">{primaRiga(item.contenuto)}</p>
        </CardShell>
      )}
      detailTitle={(item) => item.titolo}
      renderDetail={(item) => (
        <div className="max-h-[60vh] overflow-y-auto pr-1">
          <p className="whitespace-pre-wrap text-sm text-amber-100/80">{item.contenuto}</p>
        </div>
      )}
    />
  )
}
