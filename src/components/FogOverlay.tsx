import { useId } from 'react'
import type { FogStroke } from '../types'

interface FogOverlayProps {
  strokes: FogStroke[]
  width: number
  height: number
  /** presentatore: semitrasparente (il DM vede comunque attraverso).
   * spettatore: completamente opaca (nasconde del tutto la zona). */
  mode: 'presentatore' | 'spettatore'
  /** true = si parte con l'intera mappa coperta (i pennelli "rimuovi"
   * scoprono), invece che scoperta (i pennelli "aggiungi" coprono). */
  coperturaTotale?: boolean
}

/**
 * Nebbia di guerra dipinta a mano libera (non vincolata alle caselle della
 * griglia): ogni pennellata è disegnata con una maschera SVG, in bianco per
 * "aggiungere" nebbia e in nero per "toglierla" — così le pennellate di
 * cancellazione schiariscono davvero quelle sotto, invece di limitarsi a
 * sovrapporsi. Sul presentatore la nebbia resta visibile "attraverso" (per
 * non perdere di vista niente mentre si gioca), sullo spettatore copre del
 * tutto la mappa e i token sottostanti.
 */
export default function FogOverlay({ strokes, width, height, mode, coperturaTotale = false }: FogOverlayProps) {
  const maskId = useId()
  if (!coperturaTotale && strokes.length === 0) return null

  return (
    <svg
      className="pointer-events-none absolute left-0 top-0 overflow-visible"
      width={width}
      height={height}
    >
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x={0} y={0} width={width} height={height}>
          {/* Base "tutto coperto": disegnata per prima, così le pennellate
              sopra (bianche o nere) possono comunque coprire/scoprire punti
              specifici sopra di essa. */}
          {coperturaTotale && <rect x={0} y={0} width={width} height={height} fill="white" />}
          {strokes.map((s, i) =>
            s.points.length <= 1 ? (
              <circle
                key={i}
                cx={s.points[0]?.x ?? 0}
                cy={s.points[0]?.y ?? 0}
                r={s.radius}
                fill={s.modo === 'rimuovi' ? 'black' : 'white'}
              />
            ) : (
              <polyline
                key={i}
                points={s.points.map((p) => `${p.x},${p.y}`).join(' ')}
                fill="none"
                stroke={s.modo === 'rimuovi' ? 'black' : 'white'}
                strokeWidth={s.radius * 2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ),
          )}
        </mask>
      </defs>
      <rect
        x={0}
        y={0}
        width={width}
        height={height}
        fill={mode === 'spettatore' ? 'black' : 'rgba(0,0,0,0.55)'}
        mask={`url(#${maskId})`}
      />
    </svg>
  )
}
