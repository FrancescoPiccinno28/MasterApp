import {
  Ban,
  BatteryLow,
  EarOff,
  ArrowDown,
  EyeOff,
  Frown,
  Ghost,
  Hand,
  Heart,
  Link,
  Moon,
  Mountain,
  Skull,
  Sparkles,
  ZapOff,
} from 'lucide-react'
import type { ComponentType } from 'react'
import type { CondizioneId } from '../types'

export interface CondizioneDef {
  id: CondizioneId
  label: string
  icon: ComponentType<{ className?: string }>
}

// Le 15 condizioni standard di D&D 5e, con un'icona che ne suggerisca il
// significato a colpo d'occhio quando compare come piccolo badge sul token.
export const CONDIZIONI: CondizioneDef[] = [
  { id: 'accecato', label: 'Accecato', icon: EyeOff },
  { id: 'affascinato', label: 'Affascinato', icon: Heart },
  { id: 'assordato', label: 'Assordato', icon: EarOff },
  { id: 'esausto', label: 'Esausto', icon: BatteryLow },
  { id: 'spaventato', label: 'Spaventato', icon: Frown },
  { id: 'afferrato', label: 'Afferrato', icon: Hand },
  { id: 'incapacitato', label: 'Incapacitato', icon: Ban },
  { id: 'invisibile', label: 'Invisibile', icon: Ghost },
  { id: 'paralizzato', label: 'Paralizzato', icon: ZapOff },
  { id: 'pietrificato', label: 'Pietrificato', icon: Mountain },
  { id: 'avvelenato', label: 'Avvelenato', icon: Skull },
  { id: 'prono', label: 'Prono', icon: ArrowDown },
  { id: 'trattenuto', label: 'Trattenuto', icon: Link },
  { id: 'stordito', label: 'Stordito', icon: Sparkles },
  { id: 'privoDiSensi', label: 'Privo di sensi', icon: Moon },
]

export function getCondizioneDef(id: CondizioneId): CondizioneDef | undefined {
  return CONDIZIONI.find((c) => c.id === id)
}
