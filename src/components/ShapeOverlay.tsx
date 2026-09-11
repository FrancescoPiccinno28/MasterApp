import type { ReactElement } from 'react'
import type { UnitaMisuraMappa } from '../types'
import type { OverlayShape } from '../store/overlayChannel'
import { OVERLAY_FADE_MS } from '../store/overlayChannel'

interface ShapeOverlayProps {
  shape: OverlayShape
  /** Punto di origine (dove è iniziato il trascinamento), in unità
   * "naturali" della mappa (non scalate dallo zoom): coincide con l'angolo
   * del rettangolo/cono o il centro del cerchio. */
  originX: number
  originY: number
  /** Punto attuale del puntatore, sempre in unità naturali. */
  x: number
  y: number
  /** true dopo il rilascio del puntatore: la forma non cambia più e si
   * dissolve gradualmente invece di sparire di colpo. */
  fading?: boolean
  /** Dimensione in pixel di una casella della griglia e valore/unità reali
   * (metri o piedi) che rappresenta: usati per mostrare la misura della
   * forma (altezza per il cono, raggio per il cerchio, lunghezza per il
   * rettangolo). Hanno un default sensato: la label va mostrata sempre,
   * anche se chi chiama non passa questi prop o la mappa non ha ancora una
   * griglia configurata con un proprio valore. */
  cell?: number
  valoreLato?: number
  unitaMisura?: UnitaMisuraMappa
}

// Default usati quando la mappa non ha (ancora) una griglia configurata con
// un proprio valore reale: la label della misura va mostrata comunque.
const DEFAULT_CELL = 64
const DEFAULT_VALORE_LATO = 5

// Regolamento base D&D 5e: un cono ha un'apertura di 53 gradi circa.
const CONE_ANGLE_DEG = 53

/**
 * Area rossa temporanea (cono/rettangolo/cerchio) disegnata dal presentatore
 * trascinando il puntatore sulla mappa: puramente visiva ed effimera, serve
 * a indicare un'area (es. l'effetto di un incantesimo) su entrambe le
 * schermate mentre la si tiene premuta, e si dissolve dolcemente al rilascio.
 */
export default function ShapeOverlay({
  shape,
  originX,
  originY,
  x,
  y,
  fading = false,
  cell = DEFAULT_CELL,
  valoreLato = DEFAULT_VALORE_LATO,
  unitaMisura = 'ft',
}: ShapeOverlayProps) {
  const dx = x - originX
  const dy = y - originY
  const dist = Math.hypot(dx, dy)
  if (dist < 2) return null

  const fill = 'rgba(220,38,38,0.35)'
  const stroke = 'rgba(248,113,113,0.95)'

  // Misura da mostrare per la forma corrente, nell'unità reale configurata
  // sulla griglia (es. "9 m"): l'altezza per il cono, il raggio per il
  // cerchio, la lunghezza (il lato più lungo) per il rettangolo. Con i
  // default sopra, questa è sempre vera: la label va sempre mostrata.
  const showMisura = cell > 0 && valoreLato > 0
  const misuraLabel = (celleDistanza: number) => {
    const valore = Math.round(celleDistanza * valoreLato * 10) / 10
    return `${valore} ${unitaMisura === 'm' ? 'm' : 'ft'}`
  }

  let shapeEl: ReactElement
  let labelX = originX + dx / 2
  let labelY = originY + dy / 2
  let label: string | null = null

  if (shape === 'cerchio') {
    shapeEl = <circle cx={originX} cy={originY} r={dist} fill={fill} stroke={stroke} strokeWidth={2} />
    if (showMisura) label = `Raggio ${misuraLabel(dist / cell)}`
  } else if (shape === 'rettangolo') {
    const larghezza = Math.abs(dx)
    const altezza = Math.abs(dy)
    const left = dx >= 0 ? originX : originX - larghezza
    const top = dy >= 0 ? originY : originY - altezza
    shapeEl = <rect x={left} y={top} width={larghezza} height={altezza} fill={fill} stroke={stroke} strokeWidth={2} />
    if (showMisura) label = `Lunghezza ${misuraLabel(Math.max(larghezza, altezza) / cell)}`
  } else {
    const angle = Math.atan2(dy, dx)
    const half = (CONE_ANGLE_DEG * Math.PI) / 180 / 2
    const p1x = originX + dist * Math.cos(angle - half)
    const p1y = originY + dist * Math.sin(angle - half)
    const p2x = originX + dist * Math.cos(angle + half)
    const p2y = originY + dist * Math.sin(angle + half)
    shapeEl = (
      <polygon
        points={`${originX},${originY} ${p1x},${p1y} ${p2x},${p2y}`}
        fill={fill}
        stroke={stroke}
        strokeWidth={2}
      />
    )
    if (showMisura) label = `Altezza ${misuraLabel(dist / cell)}`
    labelX = originX + dx / 2
    labelY = originY + dy / 2
  }

  return (
    <svg
      className="pointer-events-none absolute left-0 top-0 overflow-visible transition-opacity ease-out"
      style={{ width: 0, height: 0, opacity: fading ? 0 : 1, transitionDuration: `${OVERLAY_FADE_MS}ms` }}
    >
      {shapeEl}
      {label && (
        <text
          x={labelX}
          y={labelY - 10}
          textAnchor="middle"
          fontSize={14}
          fontWeight={700}
          fill="#fecaca"
          stroke="#1b1712"
          strokeWidth={3}
          paintOrder="stroke"
        >
          {label}
        </text>
      )}
    </svg>
  )
}
