import {
  LayoutDashboard,
  ScrollText,
  BookOpen,
  CalendarDays,
  Users,
  Shield,
  MapPin,
  Swords,
  Sparkles,
  StickyNote,
  Lightbulb,
  Map,
  Presentation,
  Image,
  Skull,
  Clapperboard,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface NavSection {
  path: string
  label: string
  icon: LucideIcon
}

export const NAV_SECTIONS: NavSection[] = [
  { path: '/', label: 'Panoramica', icon: LayoutDashboard },
  { path: '/quest', label: 'Quest', icon: ScrollText },
  { path: '/diario', label: 'Diario', icon: BookOpen },
  { path: '/calendario', label: 'Calendario', icon: CalendarDays },
  { path: '/personaggi', label: 'PG/PNG', icon: Users },
  { path: '/fazione', label: 'Fazione', icon: Shield },
  { path: '/luoghi', label: 'Luoghi', icon: MapPin },
  { path: '/oggetti-armi', label: 'Oggetti e Armi', icon: Swords },
  { path: '/incantesimi', label: 'Incantesimi', icon: Sparkles },
  { path: '/appunti', label: 'Appunti', icon: StickyNote },
  { path: '/incontri', label: 'Incontri', icon: Skull },
  { path: '/scene', label: 'Scene', icon: Clapperboard },
  { path: '/idea', label: 'Idea', icon: Lightbulb },
  { path: '/loading-cards', label: 'Loading Cards', icon: Presentation },
  { path: '/immagini', label: 'Immagini', icon: Image },
  { path: '/map-mode', label: 'Map Mode', icon: Map },
]
