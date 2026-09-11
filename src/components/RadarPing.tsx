interface RadarPingProps {
  /** Posizione in unità "naturali" della mappa (non scalate dallo zoom). */
  x: number
  y: number
}

// Tre anelli concentrici, sfalsati nel tempo, per dare l'idea di un'onda
// radar che si propaga dal punto cliccato invece di un singolo cerchio.
const RING_COUNT = 3
const RING_DELAY_MS = 200
const RING_DURATION_MS = 1200

// Tempo totale dopo il quale l'ultimo anello è completamente svanito: chi
// mostra questo componente lo tiene montato per questa durata e poi lo
// rimuove (nessuno stato interno: è solo un'animazione CSS "a perdere").
export const RADAR_PING_TOTAL_MS = RING_DELAY_MS * (RING_COUNT - 1) + RING_DURATION_MS

/**
 * Cerchi che si ingrandiscono e svaniscono nel punto cliccato con lo
 * strumento laser attivo, come le onde di un radar: servono solo a far
 * notare per un istante dove si è cliccato, su entrambe le schermate.
 */
export default function RadarPing({ x, y }: RadarPingProps) {
  return (
    <div className="pointer-events-none absolute z-30" style={{ left: x, top: y }}>
      {Array.from({ length: RING_COUNT }).map((_, i) => (
        <div
          key={i}
          className="absolute left-0 top-0 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-red-500 animate-[radar-ping_1.2s_ease-out_forwards]"
          style={{ animationDelay: `${i * RING_DELAY_MS}ms` }}
        />
      ))}
    </div>
  )
}
