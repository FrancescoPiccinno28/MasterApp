import type { TagliaCreatura } from '../types'

/**
 * Passi di dimensione dei token sulla mappa, espressi come numero di celle
 * occupate per lato: rispecchiano le taglie standard di D&D (Minuscola →
 * Mastodontica) così che +/- sul token segua sempre una taglia "reale".
 */
export const SIZE_STEPS = [0.5, 1, 2, 3, 4] as const

export const TAGLIA_OPTIONS: TagliaCreatura[] = [
  'Minuscola',
  'Piccola',
  'Media',
  'Grande',
  'Enorme',
  'Mastodontica',
]

const TAGLIA_TO_DIMENSIONE: Record<TagliaCreatura, number> = {
  Minuscola: 0.5,
  Piccola: 1,
  Media: 1,
  Grande: 2,
  Enorme: 3,
  Mastodontica: 4,
}

export function taglieToDimensione(taglia?: TagliaCreatura): number {
  if (!taglia) return 1
  return TAGLIA_TO_DIMENSIONE[taglia] ?? 1
}

export function nextSizeStep(current: number, direction: 1 | -1): number {
  const idx = SIZE_STEPS.findIndex((s) => s === current)
  if (idx === -1) {
    // valore non standard (es. mappe vecchie): agganciati al passo più vicino
    const nearestIdx = SIZE_STEPS.reduce(
      (best, step, i) => (Math.abs(step - current) < Math.abs(SIZE_STEPS[best] - current) ? i : best),
      0,
    )
    return SIZE_STEPS[Math.min(SIZE_STEPS.length - 1, Math.max(0, nearestIdx + direction))]
  }
  const nextIdx = Math.min(SIZE_STEPS.length - 1, Math.max(0, idx + direction))
  return SIZE_STEPS[nextIdx]
}
