import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'

const KEY = 'dnd-master-tempo'

export interface GameClock {
  giorno: number
  ora: number
}

function load(): GameClock {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { giorno: 1, ora: 8 }
    const parsed = JSON.parse(raw)
    const giorno = Number(parsed.giorno)
    const ora = Number(parsed.ora)
    return {
      giorno: Number.isFinite(giorno) ? giorno : 1,
      ora: Number.isFinite(ora) ? ora : 8,
    }
  } catch {
    return { giorno: 1, ora: 8 }
  }
}

function save(clock: GameClock) {
  try {
    localStorage.setItem(KEY, JSON.stringify(clock))
  } catch {
    // storage non disponibile: ignora silenziosamente
  }
}

interface GameClockContextValue {
  clock: GameClock
  avanzaOra: (n?: number) => void
  avanzaGiorno: (n?: number) => void
  setGiorno: (giorno: number) => void
  setOra: (ora: number) => void
}

const GameClockContext = createContext<GameClockContextValue | null>(null)

export function GameClockProvider({ children }: { children: ReactNode }) {
  const [clock, setClock] = useState<GameClock>(() => load())

  useEffect(() => {
    save(clock)
  }, [clock])

  const avanzaOra = useCallback((n = 1) => {
    setClock((c) => {
      let ora = c.ora + n
      let giorno = c.giorno
      while (ora >= 24) {
        ora -= 24
        giorno += 1
      }
      while (ora < 0) {
        ora += 24
        giorno -= 1
      }
      return { giorno, ora }
    })
  }, [])

  const avanzaGiorno = useCallback((n = 1) => {
    setClock((c) => ({ ...c, giorno: c.giorno + n }))
  }, [])

  const setGiorno = useCallback((giorno: number) => {
    setClock((c) => ({ ...c, giorno: Number.isFinite(giorno) ? giorno : c.giorno }))
  }, [])

  const setOra = useCallback((ora: number) => {
    setClock((c) => ({ ...c, ora: Number.isFinite(ora) ? ((ora % 24) + 24) % 24 : c.ora }))
  }, [])

  return (
    <GameClockContext.Provider value={{ clock, avanzaOra, avanzaGiorno, setGiorno, setOra }}>
      {children}
    </GameClockContext.Provider>
  )
}

export function useGameClock() {
  const ctx = useContext(GameClockContext)
  if (!ctx) {
    throw new Error('useGameClock deve essere usato dentro <GameClockProvider>')
  }
  return ctx
}
