import { useStoredImage } from '../hooks/useStoredImage'
import type { MapToken } from '../types'

interface TurnOrderStripProps {
  /** Id dei token nell'ordine di turno (dal più alto al più basso di iniziativa). */
  ordine: string[]
  /** Indice, dentro `ordine`, di chi deve giocare il turno corrente. */
  turnoIndex: number
  tokens: MapToken[]
  resolveIcona: (token: MapToken) => { foto?: string; fotoId?: string }
  /** Filtra quali token mostrare (es. sullo spettatore si nascondono i token
   * marcati come nascosti dal presentatore). Se omesso li mostra tutti. */
  filterToken?: (token: MapToken) => boolean
}

/**
 * Striscia in alto alla mappa con i ritratti dei partecipanti al
 * combattimento, nell'ordine dei turni: chi deve giocare il turno corrente
 * viene evidenziato ingrandendolo. Mostrata sia sulla schermata presentatore
 * che su quella spettatore quando un combattimento è attivo.
 */
export default function TurnOrderStrip({
  ordine,
  turnoIndex,
  tokens,
  resolveIcona,
  filterToken,
}: TurnOrderStripProps) {
  const idCorrente = ordine[turnoIndex]

  const partecipanti = ordine
    .map((id) => tokens.find((t) => t.id === id))
    .filter((t): t is MapToken => !!t)
    .filter((t) => (filterToken ? filterToken(t) : true))

  if (partecipanti.length === 0) return null

  return (
    <div className="pointer-events-none absolute left-1/2 top-3 z-20 flex -translate-x-1/2 items-end gap-2 rounded-xl bg-[#1b1712]/85 px-3 py-2 shadow-lg">
      {partecipanti.map((t) => {
        const isCurrent = t.id === idCorrente
        const icona = resolveIcona(t)
        return (
          <div key={t.id} className="flex flex-col items-center gap-1" title={t.nome}>
            <div
              className={[
                'overflow-hidden rounded-full border-2 bg-[#14110f] transition-all duration-200',
                isCurrent
                  ? 'h-14 w-14 border-amber-400 shadow-[0_0_0_3px_rgba(251,191,36,0.35)]'
                  : 'h-9 w-9 border-amber-900/50 opacity-70',
              ].join(' ')}
            >
              <TurnPortrait foto={icona.foto} fotoId={icona.fotoId} nome={t.nome} />
            </div>
          </div>
        )
      })}
    </div>
  )
}

/**
 * Ritratto di un singolo partecipante nella striscia dei turni: componente
 * dedicato (non inline nel .map()) perché deve chiamare useStoredImage, un
 * hook, una volta per ogni partecipante.
 */
function TurnPortrait({ foto, fotoId, nome }: { foto?: string; fotoId?: string; nome: string }) {
  const stored = useStoredImage(fotoId)
  const resolved = fotoId ? stored : foto
  if (resolved) {
    return <img src={resolved} alt={nome} className="h-full w-full object-cover" />
  }
  return (
    <div className="flex h-full w-full items-center justify-center text-[9px] font-medium text-amber-100/60">
      {nome.slice(0, 2).toUpperCase()}
    </div>
  )
}
