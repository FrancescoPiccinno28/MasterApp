// Canale "in tempo reale" (nessuna persistenza) per gli overlay di
// area (cono, quadrato, cerchio) disegnati dal presentatore: servono solo a
// indicare qualcosa per un istante (es. l'area di un incantesimo) e vanno
// mostrati contemporaneamente sull'altra finestra, ma NON salvati — spariscono
// appena si rilascia il puntatore. Stesso pattern di tokenDragChannel.ts.
const CHANNEL_NAME = 'dnd-master-overlay-channel'

export type OverlayShape = 'cono' | 'rettangolo' | 'cerchio'

export type OverlayMessage =
  | { type: 'draw'; shape: OverlayShape; originX: number; originY: number; x: number; y: number }
  // Il puntatore è stato rilasciato: la forma non cambia più ma inizia a
  // dissolversi gradualmente invece di sparire di colpo.
  | { type: 'fade' }
  | { type: 'clear' }

// Durata della dissolvenza (ms) dopo il rilascio: usata sia per la
// transizione CSS dell'opacità sia per il timeout che rimuove del tutto
// l'overlay a dissolvenza completata.
export const OVERLAY_FADE_MS = 700

type Listener = (msg: OverlayMessage) => void

class OverlayChannel {
  private channel: BroadcastChannel | null = null
  private listeners = new Set<Listener>()

  constructor() {
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(CHANNEL_NAME)
      this.channel.onmessage = (e) => {
        const msg = e.data as OverlayMessage
        this.listeners.forEach((listener) => listener(msg))
      }
    }
  }

  send(msg: OverlayMessage) {
    this.channel?.postMessage(msg)
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }
}

export const overlayChannel = new OverlayChannel()
