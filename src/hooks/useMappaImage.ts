import { useStoredImage } from './useStoredImage'
import type { Mappa } from '../types'

/**
 * Risolve l'immagine di sfondo di una mappa: se la mappa usa il nuovo
 * riferimento IndexedDB (immagineId) la carica da lì; altrimenti ricade sul
 * vecchio campo `immagine` (mappe salvate prima della migrazione a
 * IndexedDB, quando l'immagine era ancora incorporata direttamente).
 */
export function useMappaImage(
  mappa: Pick<Mappa, 'immagine' | 'immagineId'> | null | undefined,
): string | undefined {
  const stored = useStoredImage(mappa?.immagineId)
  if (!mappa) return undefined
  if (mappa.immagineId) return stored
  return mappa.immagine
}
