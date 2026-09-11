import type { MapToken, Mostro, OggettoMappa, Pg, Png } from '../types'

export interface TokenCollections {
  pgs: Pg[]
  pngs: Png[]
  mostri: Mostro[]
  oggettiMappa: OggettoMappa[]
}

/**
 * L'icona di un token non viene mai duplicata dentro il token stesso (era la
 * causa di un rapido esaurimento della quota di localStorage con più mappe e
 * personaggi con foto): viene invece risolta al volo dal riferimento
 * (refId) alla scheda pg/png/mostro/oggetto-mappa di origine.
 */
export function resolveTokenIcona(token: MapToken, collections: TokenCollections): string | undefined {
  switch (token.tipo) {
    case 'pg':
      return collections.pgs.find((p) => p.id === token.refId)?.foto
    case 'png':
      return collections.pngs.find((p) => p.id === token.refId)?.foto
    case 'mostro':
      return collections.mostri.find((m) => m.id === token.refId)?.foto
    case 'oggetto':
      return collections.oggettiMappa.find((o) => o.id === token.refId)?.icona
    default:
      return undefined
  }
}
