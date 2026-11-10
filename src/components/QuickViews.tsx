import PresentableAvatar from './PresentableAvatar'
import Collapsible from './Collapsible'
import { STAT_FIELDS } from '../constants/stats'
import type { Mostro, Pg, Png, Statistiche } from '../types'

export const ATTEGGIAMENTO_LABEL: Record<string, string> = {
  alleato: 'Alleato',
  neutrale: 'Neutrale',
  ostile: 'Ostile',
  sconosciuto: 'Sconosciuto',
}

/**
 * Contenuto "scheda rapida" di un pg/png/mostro: usato sia nel modale a
 * tutto schermo aperto dalla Modalità mappa, sia incorporato in un pannello
 * a tendina (es. nel gestore incontri), che lo mostra senza aprirlo a
 * schermo intero.
 */

export function PgQuickView({
  item,
  fazioneName,
}: {
  item: Pg
  fazioneName: (id?: string) => string | undefined
}) {
  return (
    <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
      <div className="flex items-center gap-4">
        <PresentableAvatar src={item.foto} fotoId={item.fotoId} nome={item.nome} size={88} />
        <div>
          <p className="font-medium text-amber-100">{item.nome}</p>
          <p className="text-sm text-amber-100/50">
            {[item.razza, item.classe, item.livello && `Livello ${item.livello}`].filter(Boolean).join(' · ')}
          </p>
          {fazioneName(item.fazioneId) && (
            <span className="mt-1 inline-block rounded-full bg-amber-900/30 px-2 py-0.5 text-[11px] text-amber-200/70">
              {fazioneName(item.fazioneId)}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        <StatPill label="Hp" value={item.hp} />
        <StatPill label="CA" value={item.ca} />
        <StatPill label="Iniziativa" value={item.iniziativa} />
        <StatPill label="Velocità" value={item.velocita} />
      </div>

      <StatGrid statistiche={item.statistiche} />

      {item.inventario?.length > 0 && (
        <div>
          <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-amber-100/40">Inventario</h4>
          <ul className="space-y-1">
            {item.inventario.map((it, idx) => (
              <li key={idx} className="rounded-md bg-[#14110f] px-3 py-1.5 text-sm text-amber-100/80">
                {it}
              </li>
            ))}
          </ul>
        </div>
      )}

      {item.note && <DetailBlock label="Note" value={item.note} />}
    </div>
  )
}

export function PngQuickView({
  item,
  fazioneName,
  questTitolo,
}: {
  item: Png
  fazioneName: (id?: string) => string | undefined
  questTitolo: (id?: string) => string | undefined
}) {
  return (
    <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
      <div className="flex items-center gap-4">
        <PresentableAvatar src={item.foto} fotoId={item.fotoId} nome={item.nome} size={88} />
        <div>
          <div className="flex items-center gap-2">
            <p className="font-medium text-amber-100">{item.nome}</p>
            <span className="rounded-full bg-amber-900/30 px-2 py-0.5 text-[11px] font-medium text-amber-200">
              {ATTEGGIAMENTO_LABEL[item.atteggiamento] ?? item.atteggiamento}
            </span>
          </div>
          {(item.ruolo || item.luogo) && (
            <p className="text-sm text-amber-100/50">{[item.ruolo, item.luogo].filter(Boolean).join(' · ')}</p>
          )}
        </div>
      </div>

      {(fazioneName(item.fazioneId) || questTitolo(item.questId)) && (
        <div className="flex flex-wrap gap-1.5">
          {fazioneName(item.fazioneId) && (
            <span className="rounded-full bg-amber-900/30 px-2 py-0.5 text-[11px] text-amber-200/70">
              Fazione: {fazioneName(item.fazioneId)}
            </span>
          )}
          {questTitolo(item.questId) && (
            <span className="rounded-full bg-amber-900/30 px-2 py-0.5 text-[11px] text-amber-200/70">
              Quest: {questTitolo(item.questId)}
            </span>
          )}
        </div>
      )}

      {item.descrizione && <DetailBlock label="Descrizione" value={item.descrizione} />}

      <Collapsible title="Dati di combattimento">
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-2">
            <StatPill label="Hp" value={item.combattimento?.hp} />
            <StatPill label="CA" value={item.combattimento?.ca} />
            <StatPill label="Iniziativa" value={item.combattimento?.iniziativa} />
          </div>
          {item.combattimento?.attacchi && <DetailBlock label="Attacchi" value={item.combattimento.attacchi} />}
          {item.combattimento?.tratti && <DetailBlock label="Tratti" value={item.combattimento.tratti} />}
        </div>
      </Collapsible>
    </div>
  )
}

export function MostroQuickView({ item }: { item: Mostro }) {
  return (
    <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
      <div className="flex items-center gap-4">
        <PresentableAvatar src={item.foto} fotoId={item.fotoId} nome={item.nome} size={88} />
        <div>
          <p className="font-medium text-amber-100">{item.nome}</p>
          <p className="text-sm text-amber-100/50">
            {[item.taglia, item.tipo, item.allineamento].filter(Boolean).join(' · ')}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        <StatPill label="CA" value={item.ca} />
        <StatPill label="Hp" value={item.hp} />
        <StatPill label="Velocità" value={item.velocita} />
        <StatPill label="Sfida" value={item.sfida} />
      </div>

      <StatGrid statistiche={item.statistiche} />

      <div className="grid grid-cols-2 gap-2">
        <StatPill label="Vulnerabilità" value={item.vulnerabilita} />
        <StatPill label="Resistenze" value={item.resistenze} />
        <StatPill label="Immunità al danno" value={item.immunitaDanno} />
        <StatPill label="Immunità a condizioni" value={item.immunitaCondizione} />
      </div>

      {item.tratti && <DetailBlock label="Tratti" value={item.tratti} />}
      {item.azioni && <DetailBlock label="Azioni" value={item.azioni} />}
      {item.reazioni && <DetailBlock label="Reazioni" value={item.reazioni} />}
      {item.azioniLeggendarie && <DetailBlock label="Azioni leggendarie" value={item.azioniLeggendarie} />}
      {item.descrizione && <DetailBlock label="Descrizione" value={item.descrizione} />}
    </div>
  )
}


/**
 * Versione minima della scheda, usata nel gestore incontri: solo i
 * punteggi di caratteristica e i dati di combattimento (hp, ca, iniziativa,
 * velocità...). Niente fazioni, descrizione o inventario: nella barra
 * laterale del combattimento serve solo ciò che conta a turno.
 */
export function PgCombatStats({ item }: { item: Pg }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-2">
        <StatPill label="Hp" value={item.hp} />
        <StatPill label="CA" value={item.ca} />
        <StatPill label="Iniziativa" value={item.iniziativa} />
        <StatPill label="Velocità" value={item.velocita} />
      </div>
      <StatGrid statistiche={item.statistiche} />
    </div>
  )
}

export function PngCombatStats({ item }: { item: Png }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        <StatPill label="Hp" value={item.combattimento?.hp} />
        <StatPill label="CA" value={item.combattimento?.ca} />
        <StatPill label="Iniziativa" value={item.combattimento?.iniziativa} />
      </div>
      {item.combattimento?.statistiche && <StatGrid statistiche={item.combattimento.statistiche} />}
    </div>
  )
}

export function MostroCombatStats({ item }: { item: Mostro }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-2">
        <StatPill label="CA" value={item.ca} />
        <StatPill label="Hp" value={item.hp} />
        <StatPill label="Velocità" value={item.velocita} />
        <StatPill label="Sfida" value={item.sfida} />
      </div>
      <StatGrid statistiche={item.statistiche} />
    </div>
  )
}

export function StatGrid({ statistiche }: { statistiche: Statistiche }) {
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
      {STAT_FIELDS.map(({ key, short }) => (
        <div key={key} className="rounded-lg border border-amber-900/30 bg-[#14110f] p-2 text-center">
          <p className="text-[10px] uppercase text-amber-100/40">{short}</p>
          <p className="text-sm font-medium text-amber-100">{statistiche[key] || '—'}</p>
        </div>
      ))}
    </div>
  )
}

export function StatPill({ label, value }: { label: string; value?: string }) {
  return (
    <div className="rounded-lg border border-amber-900/30 bg-[#14110f] p-2 text-center">
      <p className="text-[10px] uppercase text-amber-100/40">{label}</p>
      <p className="text-sm font-medium text-amber-100">{value || '—'}</p>
    </div>
  )
}

export function DetailBlock({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <h4 className="mb-1 text-xs font-medium uppercase tracking-wide text-amber-100/40">{label}</h4>
      <p className="whitespace-pre-wrap text-sm text-amber-100/80">{value}</p>
    </div>
  )
}

