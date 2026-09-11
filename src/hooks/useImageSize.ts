import { useEffect, useState } from 'react'

export interface ImageSize {
  width: number
  height: number
}

/**
 * Restituisce le dimensioni naturali (in px) di un'immagine data la sua
 * sorgente (es. una data URL), utile per dimensionare correttamente il
 * canvas della mappa e la griglia sovrapposta.
 */
export function useImageNaturalSize(src?: string): ImageSize | null {
  const [size, setSize] = useState<ImageSize | null>(null)

  useEffect(() => {
    if (!src) {
      setSize(null)
      return
    }
    let cancelled = false
    const img = new Image()
    img.onload = () => {
      if (!cancelled) {
        setSize({ width: img.naturalWidth, height: img.naturalHeight })
      }
    }
    img.src = src
    return () => {
      cancelled = true
    }
  }, [src])

  return size
}
