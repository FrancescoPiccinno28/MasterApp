import { useState } from 'react'
import { X } from 'lucide-react'
import Modal from './Modal'

export interface PersonaggioRef {
  id: string
  tipo: 'pg' | 'png'
  nome: string
}

interface BackstoryModalProps {
  nome: string
  backstory: string
  collegamenti: string[]
  /** Tutti i pg/png disponibili per il menu a tendina, già escluso il
   * personaggio stesso. */
  opzioni: PersonaggioRef[]
  /** Altri pg/png che hanno collegato QUESTO personaggio nella propria
   * scheda: solo informativo (calcolato dall'elenco collegamenti altrui),
   * non modificabile da qui. */
  collegatoDa: PersonaggioRef[]
  onSave: (data: { backstory: string; collegamenti: string[] }) => void
  onClose: () => void
}

/**
 * Scheda grande dedicata alla backstory di un pg/png (può essere lunga, non
 * sta comoda in un campo del modulo principale) e ai suoi collegamenti con
 * altri personaggi. Si chiude solo dalla X o da "Salva" (mai cliccando
 * fuori), per non perdere per sbaglio un testo lungo mentre lo si scrive.
 */
export default function BackstoryModal({
  nome,
  backstory,
  collegamenti,
  opzioni,
  collegatoDa,
  onSave,
  onClose,
}: BackstoryModalProps) {
  const [testo, setTesto] = useState(backstory)
  const [links, setLinks] = useState<string[]>(collegamenti)
  const [selected, setSelected] = useState('')

  const disponibili = opzioni.filter((o) => !links.includes(o.id))

  const addLink = () => {
    if (!selected) return
    setLinks((cur) => [...cur, selected])
    setSelected('')
  }

  const removeLink = (id: string) => {
    setLinks((cur) => cur.filter((l) => l !== id))
  }

  return (
    <Modal title={`Backstory — ${nome}`} onClose={onClose} closeOnBackdropClick={false}>
      <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
        <textarea
          autoFocus
          value={testo}
          onChange={(e) => setTesto(e.target.value)}
          rows={14}
          placeholder="Racconta la storia di questo personaggio..."
          className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] p-3 text-sm text-amber-100 placeholder:text-amber-100/30 focus:border-amber-600 focus:outline-none"
        />

        <div>
          <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-amber-100/40">
            Collegamenti
          </h4>
          <div className="flex gap-2">
            <select
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
              className="flex-1 rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 focus:border-amber-600 focus:outline-none"
            >
              <option value="">Aggiungi un pg/png collegato...</option>
              {disponibili.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nome} ({o.tipo.toUpperCase()})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={addLink}
              disabled={!selected}
              className="shrink-0 rounded-lg bg-amber-600 px-3 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Aggiungi
            </button>
          </div>

          {links.length > 0 && (
            <ul className="mt-2 space-y-1">
              {links.map((id) => {
                const ref = opzioni.find((o) => o.id === id)
                if (!ref) return null
                return (
                  <li
                    key={id}
                    className="flex items-center justify-between rounded-md bg-[#14110f] px-3 py-1.5 text-sm text-amber-100/80"
                  >
                    <span>
                      {ref.nome} <span className="text-amber-100/40">({ref.tipo.toUpperCase()})</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => removeLink(id)}
                      className="text-amber-100/40 hover:text-red-300"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {collegatoDa.length > 0 && (
          <div>
            <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-amber-100/40">
              Collegato da
            </h4>
            <ul className="space-y-1">
              {collegatoDa.map((ref) => (
                <li
                  key={ref.id}
                  className="rounded-md bg-[#14110f] px-3 py-1.5 text-sm text-amber-100/60"
                >
                  {ref.nome} <span className="text-amber-100/40">({ref.tipo.toUpperCase()})</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="mt-6 flex justify-end gap-2 border-t border-amber-900/30 pt-4">
        <button
          onClick={onClose}
          className="rounded-lg px-4 py-2 text-sm text-amber-100/60 hover:bg-amber-900/20"
        >
          Chiudi
        </button>
        <button
          onClick={() => onSave({ backstory: testo, collegamenti: links })}
          className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500"
        >
          Salva
        </button>
      </div>
    </Modal>
  )
}
