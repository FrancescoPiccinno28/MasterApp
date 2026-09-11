interface LaserDotProps {
  /** Posizione in unità "naturali" della mappa (non scalate dallo zoom). */
  x: number
  y: number
}

/**
 * Puntino rosso acceso che segue il puntatore del presentatore quando il
 * "laser" è attivo: serve solo a rendere più evidente dove sta indicando,
 * su entrambe le schermate.
 */
export default function LaserDot({ x, y }: LaserDotProps) {
  return (
    <div
      className="pointer-events-none absolute z-30 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-600 shadow-[0_0_10px_4px_rgba(220,38,38,0.8)]"
      style={{ left: x, top: y }}
    />
  )
}
