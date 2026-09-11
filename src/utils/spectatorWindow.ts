const SPECTATOR_WINDOW_NAME = 'dnd-master-spectator'

/**
 * Apre (o riporta in primo piano) la finestra "spettatore" in una scheda
 * separata, da trascinare sul secondo monitor. Usare sempre lo stesso nome
 * di finestra fa sì che i click successivi riusino la finestra già aperta
 * invece di aprirne di nuove.
 *
 * Va richiamata ogni volta che si avvia una presentazione (foto o mappa),
 * non solo dal pulsante globale: se lo spettatore non era ancora stato
 * aperto, altrimenti "Presenta"/"Trasmetti" aggiornerebbe lo stato
 * condiviso senza che nessuna finestra sia lì a mostrarlo.
 */
export function openSpectatorWindow() {
  const url = `${window.location.origin}${window.location.pathname}#/spectator`
  window.open(url, SPECTATOR_WINDOW_NAME, 'noopener')
}
