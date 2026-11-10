import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import Modal from './Modal'
import { useMappaImage } from '../hooks/useMappaImage'
import type { Mappa } from '../types'

interface TunnelModalProps {
  mappe: Mappa[]
  /** Id della mappa aperta in questo momento: esclusa dalle opzioni,
   * perché un tunnel non deve poter collegare una mappa a se stessa. */
  mappaAttualeId: string
  collegataId?: string
  onSave: (mappaCollegataId: string | undefined) => void
  onDelete: () => void
  onClose: () => void
}

/**
 * Scheda per scegliere a quale mappa porta un token 'tunnel' (vedi
 * MapToken.mappaCollegataId): il token prende automaticamente come icona la
 * miniatura e come nome il nome della mappa scelta, risolti al volo (vedi
 * utils/mapTokens.ts), quindi qui basta scegliere la mappa di destinazione.
 */
export default function TunnelModal({
  mappe,
  mappaAttualeId,
  collegataId,
  onSave,
  onDelete,
  onClose,
}: TunnelModalProps) {
  const [selected, setSelected] = useState(collegataId ?? '')
  const opzioni = mappe.filter((m) => m.id !== mappaAttualeId)
  const anteprima = opzioni.find((m) => m.id === selected)
  const anteprimaImg = useMappaImage(anteprima)

  return (
    <Modal title="Tunnel" onClose={onClose}>
      <div className="space-y-4">
        <p className="text-xs text-amber-100/40">
          Un click su questo token, fuori dagli strumenti di disegno, passa direttamente alla mappa
          collegata. Il token mostra la sua miniatura e il suo nome.
        </p>

        <label className="flex flex-col gap-1 text-sm text-amber-100/70">
          Mappa collegata
          <select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            className="rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 focus:border-amber-600 focus:outline-none"
          >
            <option value="">Nessuna mappa scelta</option>
            {opzioni.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))}
          </select>
        </label>

        {anteprima && (
          <div className="flex items-center gap-3 rounded-lg border border-amber-900/30 bg-[#14110f] p-3">
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-md border border-amber-900/40 bg-amber-900/10">
              {anteprimaImg ? (
                <img src={anteprimaImg} alt={anteprima.nome} className="h-full w-full object-cover" />
              ) : null}
            </div>
            <p className="text-sm text-amber-100/80">{anteprima.nome}</p>
          </div>
        )}
      </div>

      <div className="mt-6 flex items-center justify-between gap-2 border-t border-amber-900/30 pt-4">
        <button
          type="button"
          onClick={onDelete}
          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-red-300/80 hover:bg-red-900/30 hover:text-red-200"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Elimina tunnel
        </button>
        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm text-amber-100/60 hover:bg-amber-900/20"
          >
            Chiudi
          </button>
          <button
            onClick={() => onSave(selected || undefined)}
            className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500"
          >
            Salva
          </button>
        </div>
      </div>
    </Modal>
  )
}
