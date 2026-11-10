import { Minus, Plus } from 'lucide-react'
import { nextSizeStep } from '../constants/mapSizes'
import type { NotaMappa } from '../types'

interface NotaMarkerProps {
  nota: NotaMappa
  /** Lato di una casella della griglia (px): la dimensione del segnalino è
   * `cell * nota.dimensione`, esattamente come un MapToken. */
  cell: number
  onOpen: () => void
  onResize: (dimensione: number) => void
}

/**
 * Segnalino numerato per le annotazioni del DM su un punto della mappa
 * (vedi NotaMappa in types): mostrato solo sullo schermo presentatore,
 * perché SpectatorView non legge mai `Mappa.note`. Stessa taglia e stesso
 * linguaggio visivo di un MapToken (cerchio con sfondo semitrasparente,
 * ridimensionabile con gli stessi passi di taglia), ma al posto di
 * un'icona mostra solo l'etichetta (`numero`): il titolo e la descrizione
 * si vedono solo aprendola con un click. Ferma la propagazione dei
 * puntatori perché il contenitore della mappa sottostante gestisce i
 * click per gli altri strumenti (nebbia, overlay, laser, e la stessa
 * aggiunta di nuove note).
 */
export default function NotaMarker({ nota, cell, onOpen, onResize }: NotaMarkerProps) {
  const dimensione = nota.dimensione ?? 1
  const size = cell * dimensione
  // Il numero di caratteri dell'etichetta conta quanto la dimensione del
  // segnalino: un'etichetta lunga ("12b") deve restare leggibile ma non
  // sporgere dal cerchio, quindi la scala anche in base alla sua lunghezza,
  // non solo al lato del segnalino.
  const fontSize = Math.max(9, Math.min(size * 0.42, (size * 1.6) / Math.max(nota.numero.length, 1)))

  return (
    <div
      className="group absolute -translate-x-1/2 -translate-y-1/2"
      style={{ left: nota.x, top: nota.y, width: size, height: size }}
    >
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation()
          onOpen()
        }}
        title={nota.titolo ? `${nota.numero} — ${nota.titolo}` : `Nota ${nota.numero}`}
        className="flex h-full w-full items-center justify-center rounded-full border border-amber-400 bg-amber-600/80 font-bold text-[#1b1712] shadow-lg outline outline-1 -outline-offset-1 outline-black/80 hover:bg-amber-500/80"
      >
        <span className="px-1 text-center leading-tight" style={{ fontSize }}>
          {nota.numero}
        </span>
      </button>

      <div className="absolute -bottom-2 left-1/2 z-20 hidden -translate-x-1/2 items-center gap-1 group-hover:flex">
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation()
            onResize(nextSizeStep(dimensione, -1))
          }}
          title="Riduci taglia"
          className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1b1712] text-amber-100/80 ring-2 ring-[#14110f] hover:bg-amber-900/60"
        >
          <Minus className="h-3 w-3" />
        </button>
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation()
            onResize(nextSizeStep(dimensione, 1))
          }}
          title="Aumenta taglia"
          className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1b1712] text-amber-100/80 ring-2 ring-[#14110f] hover:bg-amber-900/60"
        >
          <Plus className="h-3 w-3" />
        </button>
      </div>
    </div>
  )
}
