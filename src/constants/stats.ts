import type { Statistiche } from '../types'

export const STAT_FIELDS: { key: keyof Statistiche; label: string; short: string }[] = [
  { key: 'forza', label: 'Forza', short: 'FOR' },
  { key: 'destrezza', label: 'Destrezza', short: 'DES' },
  { key: 'costituzione', label: 'Costituzione', short: 'COS' },
  { key: 'intelligenza', label: 'Intelligenza', short: 'INT' },
  { key: 'saggezza', label: 'Saggezza', short: 'SAG' },
  { key: 'carisma', label: 'Carisma', short: 'CAR' },
]

export const EMPTY_STATS: Statistiche = {
  forza: '',
  destrezza: '',
  costituzione: '',
  intelligenza: '',
  saggezza: '',
  carisma: '',
}
