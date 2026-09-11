// Canale "in tempo reale" (nessuna persistenza) per mostrare sulla
// schermata spettatore lo stesso movimento fluido del token che il
// presentatore vede mentre lo trascina, non solo la posizione finale al
// rilascio. Va tenuto separato dai dati persistiti (Mappa.tokens in
// localStorage, sincronizzati da useCollection): scrivere su localStorage
// ad ogni pixel di movimento sarebbe sia inutile (è uno stato solo visivo,
// non da salvare) sia troppo lento/rumoroso. BroadcastChannel è invece
// pensato esattamente per messaggi frequenti ed effimeri tra schede dello
// stesso browser, e — come per spectatorChannel — non consegna mai i
// messaggi al mittente stesso, solo alle altre schede.
const CHANNEL_NAME = 'dnd-master-token-drag-channel'

export type TokenDragMessage =
  | { type: 'move'; tokenId: string; leftPx: number; topPx: number }
  | { type: 'end'; tokenId: string }

type Listener = (msg: TokenDragMessage) => void

class TokenDragChannel {
  private channel: BroadcastChannel | null = null
  private listeners = new Set<Listener>()

  constructor() {
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(CHANNEL_NAME)
      this.channel.onmessage = (e) => {
        const msg = e.data as TokenDragMessage
        this.listeners.forEach((listener) => listener(msg))
      }
    }
  }

  send(msg: TokenDragMessage) {
    this.channel?.postMessage(msg)
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }
}

export const tokenDragChannel = new TokenDragChannel()
