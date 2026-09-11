import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'

const KEY = 'dnd-master-sessione'

function load(): number {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return 1
    const parsed = Number(raw)
    return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1
  } catch {
    return 1
  }
}

function save(sessione: number) {
  try {
    localStorage.setItem(KEY, String(sessione))
  } catch {
    // storage non disponibile: ignora silenziosamente
  }
}

interface SessionContextValue {
  sessione: number
  incrementa: () => void
  decrementa: () => void
}

const SessionContext = createContext<SessionContextValue | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [sessione, setSessione] = useState<number>(() => load())

  useEffect(() => {
    save(sessione)
  }, [sessione])

  const incrementa = useCallback(() => {
    setSessione((s) => s + 1)
  }, [])

  const decrementa = useCallback(() => {
    setSessione((s) => Math.max(1, s - 1))
  }, [])

  return (
    <SessionContext.Provider value={{ sessione, incrementa, decrementa }}>
      {children}
    </SessionContext.Provider>
  )
}

export function useSession() {
  const ctx = useContext(SessionContext)
  if (!ctx) {
    throw new Error('useSession deve essere usato dentro <SessionProvider>')
  }
  return ctx
}
