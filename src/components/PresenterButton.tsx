import { MonitorPlay } from 'lucide-react'
import { openSpectatorWindow } from '../utils/spectatorWindow'

/**
 * Pulsante globale in basso a destra: apre (o riporta in primo piano) la
 * finestra "spettatore" in una scheda separata, da trascinare sul secondo
 * monitor.
 */
export default function PresenterButton() {
  return (
    <button
      onClick={openSpectatorWindow}
      title="Apri la modalità spettatore in una nuova finestra"
      className="fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full bg-amber-600 px-4 py-3 text-sm font-medium text-[#1b1712] shadow-xl hover:bg-amber-500"
    >
      <MonitorPlay className="h-5 w-5" />
      Modalità spettatore
    </button>
  )
}
