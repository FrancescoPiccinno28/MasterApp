import CrudPage, { CardShell } from '../components/CrudPage'
import CharacterCard from '../components/CharacterCard'
import { useCollection } from '../store/useCollection'
import { STORAGE_KEYS } from '../store/keys'
import type { Fazione, Pg, Png } from '../types'

export default function FazionePage() {
  const { items: pg } = useCollection<Pg>(STORAGE_KEYS.pg)
  const { items: png } = useCollection<Png>(STORAGE_KEYS.png)

  return (
    <CrudPage<Fazione>
      title="Fazione"
      description="Gruppi, gilde e organizzazioni del mondo di gioco."
      storageKey={STORAGE_KEYS.fazione}
      newLabel="Nuova fazione"
      emptyTitle="Nessuna fazione ancora"
      emptyDescription="Aggiungi la prima organizzazione della tua campagna."
      defaultValues={{ nome: '', allineamento: '', descrizione: '' }}
      detailTitle={(item) => item.nome}
      fields={[
        { key: 'nome', label: 'Nome', type: 'text', required: true },
        { key: 'allineamento', label: 'Allineamento / interessi', type: 'text' },
        { key: 'descrizione', label: 'Descrizione', type: 'textarea' },
      ]}
      renderCard={(item, { onEdit, onDelete, onOpenDetail }) => (
        <CardShell key={item.id} onEdit={onEdit} onDelete={onDelete} onClick={onOpenDetail}>
          <h3 className="mb-1 font-medium text-amber-100">{item.nome}</h3>
          {item.allineamento && (
            <p className="mb-1 text-xs text-amber-100/40">{item.allineamento}</p>
          )}
          {item.descrizione && (
            <p className="line-clamp-3 text-sm text-amber-100/60">{item.descrizione}</p>
          )}
        </CardShell>
      )}
      renderDetail={(item) => {
        const membriPg = pg.filter((p) => p.fazioneId === item.id)
        const membriPng = png.filter((p) => p.fazioneId === item.id)
        const totale = membriPg.length + membriPng.length

        return (
          <div className="space-y-4">
            {item.allineamento && (
              <p className="text-xs text-amber-100/40">{item.allineamento}</p>
            )}
            {item.descrizione && (
              <div>
                <h4 className="mb-1 text-xs font-medium uppercase tracking-wide text-amber-100/40">
                  Descrizione
                </h4>
                <p className="whitespace-pre-wrap text-sm text-amber-100/80">{item.descrizione}</p>
              </div>
            )}

            <div>
              <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-amber-100/40">
                Membri collegati
              </h4>
              {totale === 0 ? (
                <p className="text-sm text-amber-100/40">
                  Nessun pg o png è collegato a questa fazione.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {membriPg.map((p) => (
                    <CharacterCard key={p.id} nome={p.nome} foto={p.foto} badge="PG" />
                  ))}
                  {membriPng.map((p) => (
                    <CharacterCard key={p.id} nome={p.nome} foto={p.foto} badge="PNG" />
                  ))}
                </div>
              )}
            </div>
          </div>
        )
      }}
    />
  )
}
