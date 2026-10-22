import CrudPage, { CardShell } from '../components/CrudPage'
import { STORAGE_KEYS } from '../store/keys'
import type { Scena } from '../types'

function primaRiga(descrizione: string) {
  return descrizione.split('\n').find((riga) => riga.trim() !== '') ?? ''
}

/**
 * Scene pre-scritte: un nome e una descrizione anche molto lunga (es. il
 * testo da leggere o riassumere ai giocatori quando entrano in un luogo o
 * vivono un momento della storia). Pensate per essere ritrovate e lette al
 * volo da Map Mode tramite il bottone "Scene" in alto, cercandole per nome.
 */
export default function ScenePage() {
  return (
    <CrudPage<Scena>
      title="Scene"
      description="Descrizioni pronte da ritrovare e leggere al volo durante la sessione."
      storageKey={STORAGE_KEYS.scene}
      newLabel="Nuova scena"
      emptyTitle="Nessuna scena ancora"
      emptyDescription="Scrivi la prima scena."
      defaultValues={{ nome: '', descrizione: '' }}
      fields={[
        { key: 'nome', label: 'Nome', type: 'text', required: true },
        { key: 'descrizione', label: 'Descrizione', type: 'textarea', required: true },
      ]}
      renderCard={(item, { onEdit, onDelete, onOpenDetail }) => (
        <CardShell key={item.id} onEdit={onEdit} onDelete={onDelete} onClick={onOpenDetail}>
          <h3 className="mb-1 font-medium text-amber-100">{item.nome}</h3>
          <p className="truncate text-sm text-amber-100/60">{primaRiga(item.descrizione)}</p>
        </CardShell>
      )}
      detailTitle={(item) => item.nome}
      renderDetail={(item) => (
        <div className="max-h-[60vh] overflow-y-auto pr-1">
          <p className="whitespace-pre-wrap text-sm text-amber-100/80">{item.descrizione}</p>
        </div>
      )}
    />
  )
}
