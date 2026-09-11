import { useSyncExternalStore } from 'react'

const CHANNEL_NAME = 'dnd-master-spectator-channel'
const STORAGE_KEY = 'dnd-master-spectator-presentazione'

export type Presentazione =
  | { tipo: 'foto'; nome: string; foto: string }
  | { tipo: 'mappa'; mappaId: string }

type Listener = () => void

function load(): Presentazione | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Presentazione) : null
  } catch {
    return null
  }
}

/**
 * Canale condiviso tra la finestra del presentatore e quella dello spettatore
 * (due schede/finestre dello stesso browser, sullo stesso monitor esteso).
 * Usa BroadcastChannel quando disponibile e l'evento 'storage' come fallback,
 * così la finestra spettatore reagisce subito a "Presenta" / "Interrompi".
 */
class SpectatorChannelStore {
  private value: Presentazione | null
  private listeners = new Set<Listener>()
  private channel: BroadcastChannel | null = null

  constructor() {
    this.value = load()
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(CHANNEL_NAME)
      this.channel.onmessage = (e) => {
        this.value = (e.data as Presentazione | null) ?? null
        this.emit()
      }
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (e) => {
        if (e.key === STORAGE_KEY) {
          this.value = load()
          this.emit()
        }
      })
    }
  }

  private emit() {
    this.listeners.forEach((listener) => listener())
  }

  getSnapshot = (): Presentazione | null => this.value

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  present(payload: Presentazione) {
    this.value = payload
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    } catch {
      // storage non disponibile: ignora silenziosamente
    }
    this.channel?.postMessage(payload)
    this.emit()
  }

  clear() {
    this.value = null
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // storage non disponibile: ignora silenziosamente
    }
    this.channel?.postMessage(null)
    this.emit()
  }
}

export const spectatorChannel = new SpectatorChannelStore()

export function useSpectatorPresentazione() {
  return useSyncExternalStore(spectatorChannel.subscribe, spectatorChannel.getSnapshot)
}
