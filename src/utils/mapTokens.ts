import type { Mappa, MapToken, Mostro, OggettoMappa, Pg, Png } from '../types'

export interface TokenCollections {
  pgs: Pg[]
  pngs: Png[]
  mostri: Mostro[]
  oggettiMappa: OggettoMappa[]
  mappe: Mappa[]
}

export interface TokenIcona {
  foto?: string
  /** Id di un'immagine salvata in IndexedDB (vedi store/imageStore.ts): se
   * presente ha la precedenza su `foto`. */
  fotoId?: string
}

/**
 * Risolve la mappa collegata a un token 'tunnel' (vedi MapToken.mappaCollegataId).
 * Centralizzato qui perché serve sia per l'icona (miniatura della mappa
 * collegata) sia per il nome da mostrare sul token, e in entrambi i casi
 * deve restare "live": se la mappa collegata viene rinominata o la sua
 * immagine cambiata, il token lo riflette subito, perché non ne copia mai
 * i dati, li risolve al volo dal riferimento.
 */
export function resolveTunnelMappa(token: MapToken, mappe: Mappa[]): Mappa | undefined {
  if (token.tipo !== 'tunnel' || !token.mappaCollegataId) return undefined
  return mappe.find((m) => m.id === token.mappaCollegataId)
}

/**
 * L'icona di un token non viene mai duplicata dentro il token stesso (era la
 * causa di un rapido esaurimento della quota di localStorage con più mappe e
 * personaggi con foto): viene invece risolta al volo dal riferimento
 * (refId) alla scheda pg/png/mostro/oggetto-mappa di origine (o, per i
 * tunnel, dalla mappa collegata).
 */
export function resolveTokenIcona(token: MapToken, collections: TokenCollections): TokenIcona {
  switch (token.tipo) {
    case 'pg': {
      const pg = collections.pgs.find((p) => p.id === token.refId)
      return { foto: pg?.foto, fotoId: pg?.fotoId }
    }
    case 'png': {
      const png = collections.pngs.find((p) => p.id === token.refId)
      return { foto: png?.foto, fotoId: png?.fotoId }
    }
    case 'mostro': {
      const mostro = collections.mostri.find((m) => m.id === token.refId)
      return { foto: mostro?.foto, fotoId: mostro?.fotoId }
    }
    case 'oggetto':
      return { foto: collections.oggettiMappa.find((o) => o.id === token.refId)?.icona }
    case 'tunnel': {
      const mappa = resolveTunnelMappa(token, collections.mappe)
      return { foto: mappa?.immagine, fotoId: mappa?.immagineId }
    }
    default:
      return {}
  }
}
