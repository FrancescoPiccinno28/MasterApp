import CrudPage, { CardShell } from '../components/CrudPage'
import { STORAGE_KEYS } from '../store/keys'
import type { Quest } from '../types'

const STATO_STYLE: Record<string, string> = {
  attiva: 'bg-emerald-500/15 text-emerald-300',
  completata: 'bg-sky-500/15 text-sky-300',
  fallita: 'bg-red-500/15 text-red-300',
  in_pausa: 'bg-amber-500/15 text-amber-300',
}

const STATO_LABEL: Record<string, string> = {
  attiva: 'Attiva',
  completata: 'Completata',
  fallita: 'Fallita',
  in_pausa: 'In pausa',
}

export default function QuestPage() {
  return (
    <CrudPage<Quest>
      title="Quest"
      description="Missioni e obiettivi della campagna."
      storageKey={STORAGE_KEYS.quest}
      newLabel="Nuova quest"
      emptyTitle="Nessuna quest attiva"
      emptyDescription="Le missioni attive della campagna appariranno qui."
      defaultValues={{
        titolo: '',
        assegnataDa: '',
        obiettivi: '',
        descrizione: '',
        stato: 'attiva',
        ricompensa: '',
      }}
      defaultFilterKey="attiva"
      detailTitle={(item) => item.titolo}
      filters={[
        {
          key: 'attiva',
          label: 'Attive',
          predicate: (q) => q.stato === 'attiva',
          emptyTitle: 'Nessuna quest attiva',
          emptyDescription: 'Al momento non ci sono missioni attive.',
        },
        {
          key: 'completata',
          label: 'Completate',
          predicate: (q) => q.stato === 'completata',
          emptyTitle: 'Nessuna quest completata',
          emptyDescription: 'Le missioni concluse con successo appariranno qui.',
        },
        {
          key: 'fallita',
          label: 'Fallite',
          predicate: (q) => q.stato === 'fallita',
          emptyTitle: 'Nessuna quest fallita',
          emptyDescription: 'Le missioni fallite appariranno qui.',
        },
        {
          key: '__all__',
          label: 'Tutte',
          predicate: () => true,
          emptyTitle: 'Nessuna quest ancora',
          emptyDescription: 'Aggiungi la prima missione della tua campagna.',
        },
      ]}
      fields={[
        { key: 'titolo', label: 'Titolo', type: 'text', required: true },
        {
          key: 'stato',
          label: 'Stato',
          type: 'select',
          required: true,
          options: [
            { value: 'attiva', label: 'Attiva' },
            { value: 'in_pausa', label: 'In pausa' },
            { value: 'completata', label: 'Completata' },
            { value: 'fallita', label: 'Fallita' },
          ],
        },
        {
          key: 'assegnataDa',
          label: 'Assegnata da',
          type: 'text',
          placeholder: 'Chi ha affidato la quest al party',
        },
        {
          key: 'obiettivi',
          label: 'Obiettivi',
          type: 'textarea',
          placeholder: 'Cosa deve fare il party, in breve',
        },
        { key: 'descrizione', label: 'Descrizione completa', type: 'textarea' },
        { key: 'ricompensa', label: 'Ricompensa', type: 'text', placeholder: 'Opzionale' },
      ]}
      renderCard={(item, { onEdit, onDelete, onOpenDetail }) => (
        <CardShell key={item.id} onEdit={onEdit} onDelete={onDelete} onClick={onOpenDetail}>
          <div className="mb-2 flex items-center gap-2">
            <h3 className="font-medium text-amber-100">{item.titolo}</h3>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${STATO_STYLE[item.stato] ?? ''}`}
            >
              {STATO_LABEL[item.stato] ?? item.stato}
            </span>
          </div>
          {item.obiettivi && (
            <p className="line-clamp-3 text-sm text-amber-100/60">
              <span className="text-amber-100/40">Obiettivi: </span>
              {item.obiettivi}
            </p>
          )}
          {item.ricompensa && (
            <p className="mt-2 text-xs text-amber-400/70">Ricompensa: {item.ricompensa}</p>
          )}
        </CardShell>
      )}
      renderDetail={(item) => (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${STATO_STYLE[item.stato] ?? ''}`}
            >
              {STATO_LABEL[item.stato] ?? item.stato}
            </span>
            {item.assegnataDa && (
              <span className="text-xs text-amber-100/40">Assegnata da {item.assegnataDa}</span>
            )}
          </div>

          {item.obiettivi && (
            <div>
              <h4 className="mb-1 text-xs font-medium uppercase tracking-wide text-amber-100/40">
                Obiettivi
              </h4>
              <p className="whitespace-pre-wrap text-sm text-amber-100/80">{item.obiettivi}</p>
            </div>
          )}

          {item.descrizione && (
            <div>
              <h4 className="mb-1 text-xs font-medium uppercase tracking-wide text-amber-100/40">
                Descrizione completa
              </h4>
              <p className="whitespace-pre-wrap text-sm text-amber-100/80">{item.descrizione}</p>
            </div>
          )}

          {item.ricompensa && (
            <div>
              <h4 className="mb-1 text-xs font-medium uppercase tracking-wide text-amber-100/40">
                Ricompensa
              </h4>
              <p className="text-sm text-amber-100/80">{item.ricompensa}</p>
            </div>
          )}
        </div>
      )}
    />
  )
}
