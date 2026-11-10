import type { ReactNode } from 'react'
import { X } from 'lucide-react'

interface ModalProps {
  title: string
  onClose: () => void
  children: ReactNode
  /** Se false, il click sullo sfondo non chiude la modale: resta
   * chiudibile solo dalla X (o da un'azione esplicita nel contenuto, es.
   * un pulsante "Salva"). Utile per contenuti lunghi da scrivere (es. una
   * backstory) dove un click accidentale fuori non deve far perdere il
   * testo. Default true: comportamento storico, invariato ovunque non
   * venga passato esplicitamente. */
  closeOnBackdropClick?: boolean
}

export default function Modal({ title, onClose, children, closeOnBackdropClick = true }: ModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
      onClick={closeOnBackdropClick ? onClose : undefined}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-amber-900/40 bg-[#1f1a14] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-amber-100">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-amber-100/50 hover:bg-amber-900/30 hover:text-amber-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
