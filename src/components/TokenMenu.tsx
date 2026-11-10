import { useEffect, useRef, useState } from 'react'
import { Eye, EyeOff, Shield, Swords, X } from 'lucide-react'
import { CONDIZIONI } from '../constants/conditions'
import { useStoredImage } from '../hooks/useStoredImage'
import type { CondizioneId, TokenCondizione } from '../types'

interface TokenMenuProps {
  x: number
  y: number
  nome: string
  icona?: string
  /** Id di un'immagine salvata in IndexedDB (vedi store/imageStore.ts): se
   * presente ha la precedenza su `icona`. */
  iconaId?: string
  canOpenSheet: boolean
  onOpenSheet: () => void
  nascosto: boolean
  onToggleNascosto: () => void
  condizioni: TokenCondizione[]
  onToggleCondizione: (id: CondizioneId) => void
  onSetEsaustoLivello: (livello: number) => void
  /** Se true, il token è già tra i partecipanti al combattimento corrente. */
  inCombattimento: boolean
  onAddToCombattimento: () => void
  onClose: () => void
}

/**
 * Piccolo menu che si apre cliccando un token sulla mappa (schermata
 * presentatore): permette di aprire la scheda collegata, nascondere il
 * token dallo schermo spettatore e assegnargli le condizioni di D&D. Si
 * chiude cliccando fuori o sulla X.
 */
export default function TokenMenu({
  x,
  y,
  nome,
  icona,
  iconaId,
  canOpenSheet,
  onOpenSheet,
  nascosto,
  onToggleNascosto,
  condizioni,
  onToggleCondizione,
  onSetEsaustoLivello,
  inCombattimento,
  onAddToCombattimento,
  onClose,
}: TokenMenuProps) {
  const [showCondizioni, setShowCondizioni] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const storedIcona = useStoredImage(iconaId)
  const iconaRisolta = iconaId ? storedIcona : icona

  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose()
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [onClose])

  const esausto = condizioni.find((c) => c.id === 'esausto')

  return (
    <div
      ref={ref}
      className="fixed z-50 w-[260px] max-w-[calc(100vw-16px)] overflow-hidden rounded-xl border border-amber-900/40 bg-[#1f1a14] shadow-2xl"
      style={{ left: x, top: y, transform: 'translate(-50%, calc(-100% - 14px))' }}
    >
      <div className="flex items-center gap-3 border-b border-amber-900/30 p-3">
        <button
          onClick={onOpenSheet}
          disabled={!canOpenSheet}
          title={canOpenSheet ? 'Apri scheda' : 'Nessuna scheda collegata'}
          className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-amber-900/40 bg-[#14110f] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {iconaRisolta ? (
            <img src={iconaRisolta} alt="" className="h-full w-full object-cover" />
          ) : (
            <Swords className="h-5 w-5 text-amber-100/50" />
          )}
        </button>
        <p className="min-w-0 flex-1 truncate text-sm font-semibold text-amber-100">{nome}</p>
        <button
          onClick={onClose}
          className="rounded-md p-1 text-amber-100/40 hover:bg-amber-900/30 hover:text-amber-100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-1 p-2">
        <button
          onClick={onAddToCombattimento}
          title={inCombattimento ? 'Già nel combattimento' : 'Aggiungi al combattimento'}
          className={[
            'flex flex-col items-center gap-1 rounded-lg py-2 text-[11px]',
            inCombattimento ? 'bg-amber-900/40 text-amber-200' : 'text-amber-100/70 hover:bg-amber-900/30',
          ].join(' ')}
        >
          <Swords className="h-4 w-4" />
          {inCombattimento ? 'In combatt.' : 'Combatti'}
        </button>
        <button
          onClick={onToggleNascosto}
          title={nascosto ? 'Mostra sullo schermo spettatore' : 'Nascondi dallo schermo spettatore'}
          className={[
            'flex flex-col items-center gap-1 rounded-lg py-2 text-[11px]',
            nascosto ? 'bg-amber-900/40 text-amber-200' : 'text-amber-100/70 hover:bg-amber-900/30',
          ].join(' ')}
        >
          {nascosto ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          {nascosto ? 'Nascosto' : 'Visibile'}
        </button>
        <button
          onClick={() => setShowCondizioni((v) => !v)}
          title="Condizioni"
          className={[
            'flex flex-col items-center gap-1 rounded-lg py-2 text-[11px]',
            showCondizioni || condizioni.length > 0
              ? 'bg-amber-900/40 text-amber-200'
              : 'text-amber-100/70 hover:bg-amber-900/30',
          ].join(' ')}
        >
          <Shield className="h-4 w-4" />
          {condizioni.length > 0 ? `Condiz. (${condizioni.length})` : 'Condizioni'}
        </button>
      </div>

      {showCondizioni && (
        <div className="max-h-64 overflow-y-auto border-t border-amber-900/30 p-2">
          <div className="grid grid-cols-2 gap-1">
            {CONDIZIONI.map((c) => {
              const active = condizioni.some((cc) => cc.id === c.id)
              const Icon = c.icon
              return (
                <button
                  key={c.id}
                  onClick={() => onToggleCondizione(c.id)}
                  className={[
                    'flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs',
                    active ? 'bg-amber-600 text-[#1b1712]' : 'text-amber-100/70 hover:bg-amber-900/30',
                  ].join(' ')}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{c.label}</span>
                </button>
              )
            })}
          </div>
          {esausto && (
            <div className="mt-2 flex items-center justify-between rounded-lg bg-amber-900/20 px-2 py-1.5">
              <span className="text-xs text-amber-100/70">Livello esaustione</span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5, 6].map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => onSetEsaustoLivello(lvl)}
                    className={[
                      'flex h-5 w-5 items-center justify-center rounded text-[10px]',
                      (esausto.livello ?? 1) === lvl
                        ? 'bg-amber-600 text-[#1b1712]'
                        : 'bg-[#14110f] text-amber-100/60',
                    ].join(' ')}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
