import { useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Minus, Plus, PenLine } from 'lucide-react'
import Modal from './Modal'
import { useSession } from '../store/SessionContext'
import { useCollection } from '../store/useCollection'
import { STORAGE_KEYS } from '../store/keys'
import type { Appunto } from '../types'

export default function SessionBar() {
  const { sessione, incrementa, decrementa } = useSession()
  const { items, add, update } = useCollection<Appunto>(STORAGE_KEYS.appunti)

  const [isOpen, setIsOpen] = useState(false)
  const [testo, setTesto] = useState('')

  const openWrite = () => {
    setTesto('')
    setIsOpen(true)
  }

  const salvaEntry = (raw: string) => {
    const contenuto = raw.trim()
    if (!contenuto) return
    const titolo = `Sessione ${sessione}`
    const esistente = items.find((a) => a.titolo === titolo)
    if (esistente) {
      const nuovoContenuto = esistente.contenuto ? `${esistente.contenuto}\n\n${contenuto}` : contenuto
      update(esistente.id, { contenuto: nuovoContenuto })
    } else {
      add({ titolo, contenuto } as unknown as Omit<Appunto, 'id' | 'dataCreazione' | 'dataAggiornamento'>)
    }
  }

  const close = () => {
    salvaEntry(testo)
    setTesto('')
    setIsOpen(false)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      close()
    }
  }

  return (
    <div className="flex items-center justify-end gap-3 border-b border-amber-900/30 bg-[#1b1712] px-6 py-3">
      <div className="flex items-center gap-2 rounded-lg border border-amber-900/40 px-3 py-1.5">
        <span className="text-xs font-medium uppercase tracking-wide text-amber-100/50">Sessione</span>
        <button
          onClick={decrementa}
          className="rounded-md p-1 text-amber-100/60 hover:bg-amber-900/30 hover:text-amber-100"
          aria-label="Sessione precedente"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="w-6 text-center text-sm font-semibold text-amber-100">{sessione}</span>
        <button
          onClick={incrementa}
          className="rounded-md p-1 text-amber-100/60 hover:bg-amber-900/30 hover:text-amber-100"
          aria-label="Sessione successiva"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      <button
        onClick={openWrite}
        className="flex items-center gap-2 rounded-lg bg-amber-600 px-3 py-1.5 text-sm font-medium text-[#1b1712] hover:bg-amber-500"
      >
        <PenLine className="h-4 w-4" />
        Scrivi
      </button>

      {isOpen && (
        <Modal title={`Appunto - Sessione ${sessione}`} onClose={close}>
          <div className="space-y-3">
            <textarea
              autoFocus
              rows={8}
              value={testo}
              onChange={(e) => setTesto(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Scrivi qui quello che succede durante la sessione..."
              className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
            />
            <p className="text-xs text-amber-100/40">
              Premi Invio per salvare l'appunto e chiudere. Shift+Invio per andare a capo senza salvare.
            </p>
            <div className="flex justify-end gap-2 border-t border-amber-900/30 pt-4">
              <button
                type="button"
                onClick={close}
                className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500"
              >
                Chiudi
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
