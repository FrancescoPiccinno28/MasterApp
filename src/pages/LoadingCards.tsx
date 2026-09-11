import CrudPage, { CardShell } from '../components/CrudPage'
import { STORAGE_KEYS } from '../store/keys'
import type { LoadingCard } from '../types'

function primaRiga(testo: string) {
  return testo.split('\n').find((riga) => riga.trim() !== '') ?? ''
}

export default function LoadingCardsPage() {
  return (
    <CrudPage<LoadingCard>
      title="Loading Cards"
      description="Informazioni e curiosità generiche mostrate a rotazione sullo schermo spettatore mentre si è in attesa."
      storageKey={STORAGE_KEYS.loadingCards}
      newLabel="Nuova card"
      emptyTitle="Nessuna loading card ancora"
      emptyDescription="Aggiungi la prima informazione da mostrare sullo schermo spettatore."
      defaultValues={{ testo: '' }}
      fields={[{ key: 'testo', label: 'Testo della card', type: 'textarea', required: true }]}
      renderCard={(item, { onEdit, onDelete, onOpenDetail }) => (
        <CardShell key={item.id} onEdit={onEdit} onDelete={onDelete} onClick={onOpenDetail}>
          <p className="truncate text-sm text-amber-100/80">{primaRiga(item.testo)}</p>
        </CardShell>
      )}
      detailTitle={() => 'Loading Card'}
      renderDetail={(item) => (
        <div className="max-h-[60vh] overflow-y-auto pr-1">
          <p className="whitespace-pre-wrap text-sm text-amber-100/80">{item.testo}</p>
        </div>
      )}
    />
  )
}
