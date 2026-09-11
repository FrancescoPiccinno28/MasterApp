interface MapGridOverlayProps {
  cell: number
  width: number
  height: number
  /** Offset (px, coordinate naturali dell'immagine) dell'angolo in alto a
   * sinistra della cella (0,0), per allineare la griglia a una griglia già
   * disegnata sull'immagine di sfondo. */
  offsetX?: number
  offsetY?: number
}

/**
 * Reticolo sovrapposto alla mappa: puramente visivo, disegnato con un
 * pattern CSS ripetuto della dimensione della cella scelta.
 */
export default function MapGridOverlay({ cell, width, height, offsetX = 0, offsetY = 0 }: MapGridOverlayProps) {
  return (
    <div
      className="pointer-events-none absolute inset-0"
      style={{
        width,
        height,
        backgroundImage:
          'linear-gradient(to right, rgba(226,196,140,0.75) 1.5px, transparent 1.5px), linear-gradient(to bottom, rgba(226,196,140,0.75) 1.5px, transparent 1.5px)',
        backgroundSize: `${cell}px ${cell}px`,
        backgroundPosition: `${offsetX}px ${offsetY}px`,
      }}
    />
  )
}
