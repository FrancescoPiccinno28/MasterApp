// Canale "in tempo reale" (nessuna persistenza) per il puntatore laser: la
// posizione del mouse del presentatore sulla mappa viene trasmessa
// all'istante alla schermata spettatore (ed è già visibile in locale sul
// presentatore), per indicare a voce "guarda qui" senza lasciare alcuna
// traccia permanente. Stesso pattern di tokenDragChannel.ts.
const CHANNEL_NAME = 'dnd-master-laser-channel'

export type LaserMessage =
  | { type: 'point'; x: number; y: number }
  | { type: 'hide' }
  // Click effettuato con lo strumento laser attivo: mostra un'onda radar
  // effimera nel punto cliccato, su entrambe le schermate, senza lasciare
  // alcuna traccia permanente. `id` distingue i ping sovrapposti.
  | { type: 'ping'; x: number; y: number; id: string }

type Listener = (msg: LaserMessage) => void

class LaserChannel {
  private channel: BroadcastChannel | null = null
  private listeners = new Set<Listener>()

  constructor() {
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(CHANNEL_NAME)
      this.channel.onmessage = (e) => {
        const msg = e.data as LaserMessage
        this.listeners.forEach((listener) => listener(msg))
      }
    }
  }

  send(msg: LaserMessage) {
    this.channel?.postMessage(msg)
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }
}

export const laserChannel = new LaserChannel()
