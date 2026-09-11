import { X, MonitorPlay, MonitorX } from 'lucide-react'
import { spectatorChannel, useSpectatorPresentazione } from '../store/spectatorChannel'

interface PhotoLightboxProps {
  src: string
  nome: string
  onClose: () => void
}

export default function PhotoLightbox({ src, nome, onClose }: PhotoLightboxProps) {
  const presentazione = useSpectatorPresentazione()
  const inPresentazione = presentazione?.tipo === 'foto' && presentazione.foto === src

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-6"
      onClick={onClose}
    >
      <button
        onClick={(e) => {
          e.stopPropagation()
          onClose()
        }}
        className="absolute right-6 top-6 rounded-md p-2 text-amber-100/70 hover:bg-amber-900/40 hover:text-amber-100"
      >
        <X className="h-6 w-6" />
      </button>
      <div
        className="flex max-h-full max-w-3xl flex-col items-center gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={src}
          alt={nome}
          className="max-h-[70vh] max-w-full rounded-xl border border-amber-900/40 object-contain"
        />
        <p className="text-lg font-medium text-amber-100">{nome}</p>
        {inPresentazione ? (
          <button
            onClick={() => spectatorChannel.clear()}
            className="flex items-center gap-2 rounded-lg border border-amber-600 px-4 py-2 text-sm font-medium text-amber-300 hover:bg-amber-900/30"
          >
            <MonitorX className="h-4 w-4" />
            Interrompi presentazione
          </button>
        ) : (
          <button
            onClick={() => spectatorChannel.present({ tipo: 'foto', nome, foto: src })}
            className="flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500"
          >
            <MonitorPlay className="h-4 w-4" />
            Presenta su schermo spettatore
          </button>
        )}
      </div>
    </div>
  )
}
