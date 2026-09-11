import type { FogStroke } from '../types'

// Canale "in tempo reale" (nessuna persistenza) per l'anteprima della
// pennellata di nebbia mentre il presentatore la sta ancora disegnando: la
// pennellata VERA e propria viene salvata su Mappa.fog solo al rilascio del
// puntatore (per non scrivere su localStorage ad ogni pixel di movimento,
// come già evitato per il trascinamento dei token). Nel frattempo, questo
// canale mostra la stessa anteprima in diretta sull'altra finestra. Stesso
// pattern di tokenDragChannel.ts.
const CHANNEL_NAME = 'dnd-master-fog-channel'

export type FogMessage = { type: 'stroke'; stroke: FogStroke } | { type: 'end' }

type Listener = (msg: FogMessage) => void

class FogChannel {
  private channel: BroadcastChannel | null = null
  private listeners = new Set<Listener>()

  constructor() {
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(CHANNEL_NAME)
      this.channel.onmessage = (e) => {
        const msg = e.data as FogMessage
        this.listeners.forEach((listener) => listener(msg))
      }
    }
  }

  send(msg: FogMessage) {
    this.channel?.postMessage(msg)
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }
}

export const fogChannel = new FogChannel()
