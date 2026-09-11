import { useEffect, useState } from 'react'
import { getCachedImage, loadImage } from '../store/imageStore'

/**
 * Risolve in modo reattivo un'immagine salvata in IndexedDB a partire dal
 * suo id (vedi store/imageStore.ts). Se l'immagine è già in cache la
 * restituisce subito (nessuno sfarfallio), altrimenti la carica in
 * background e aggiorna il componente quando è pronta.
 */
export function useStoredImage(id?: string): string | undefined {
  const [src, setSrc] = useState<string | undefined>(() => (id ? getCachedImage(id) : undefined))

  useEffect(() => {
    if (!id) {
      setSrc(undefined)
      return
    }
    const cached = getCachedImage(id)
    if (cached) {
      setSrc(cached)
      return
    }
    let cancelled = false
    loadImage(id).then((value) => {
      if (!cancelled) setSrc(value)
    })
    return () => {
      cancelled = true
    }
  }, [id])

  return src
}
