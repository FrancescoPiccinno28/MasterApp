import CrudPage, { CardShell } from '../components/CrudPage'
import { STORAGE_KEYS } from '../store/keys'
import type { Incantesimo } from '../types'

export default function IncantesimiPage() {
  return (
    <CrudPage<Incantesimo>
      title="Incantesimi"
      description="Gli incantesimi rilevanti per la tua campagna."
      storageKey={STORAGE_KEYS.incantesimi}
      newLabel="Nuovo incantesimo"
      emptyTitle="Nessun incantesimo ancora"
      emptyDescription="Aggiungi il primo incantesimo."
      defaultValues={{ nome: '', livello: '', scuola: '', descrizione: '' }}
      fields={[
        { key: 'nome', label: 'Nome', type: 'text', required: true },
        { key: 'livello', label: 'Livello', type: 'text', placeholder: 'Es. Trucchetto, 1°, 2°...' },
        { key: 'scuola', label: 'Scuola di magia', type: 'text' },
        { key: 'descrizione', label: 'Effetto', type: 'textarea' },
      ]}
      renderCard={(item, { onEdit, onDelete }) => (
        <CardShell key={item.id} onEdit={onEdit} onDelete={onDelete}>
          <h3 className="mb-1 font-medium text-amber-100">{item.nome}</h3>
          {(item.livello || item.scuola) && (
            <p className="mb-1 text-xs text-amber-100/40">
              {[item.livello, item.scuola].filter(Boolean).join(' · ')}
            </p>
          )}
          {item.descrizione && (
            <p className="line-clamp-3 text-sm text-amber-100/60">{item.descrizione}</p>
          )}
        </CardShell>
      )}
    />
  )
}
