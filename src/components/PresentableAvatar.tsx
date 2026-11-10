import { useState } from 'react'
import { Expand } from 'lucide-react'
import Avatar from './Avatar'
import PhotoLightbox from './PhotoLightbox'
import { useStoredImage } from '../hooks/useStoredImage'

interface PresentableAvatarProps {
  src?: string
  /** Id di un'immagine salvata in IndexedDB (vedi store/imageStore.ts): se
   * presente ha la precedenza su `src`. */
  fotoId?: string
  nome: string
  size?: number
}

/**
 * Avatar cliccabile: se c'è una foto, cliccandola si apre una visuale
 * ingrandita da cui è possibile presentarla a tutto schermo sulla finestra
 * spettatore (vedi PhotoLightbox).
 */
export default function PresentableAvatar({ src, fotoId, nome, size = 88 }: PresentableAvatarProps) {
  const [open, setOpen] = useState(false)
  const stored = useStoredImage(fotoId)
  const resolved = fotoId ? stored : src

  if (!resolved) {
    return <Avatar src={src} fotoId={fotoId} size={size} />
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group relative shrink-0 cursor-zoom-in rounded-full"
        title="Ingrandisci e presenta"
      >
        <Avatar src={src} fotoId={fotoId} size={size} />
        <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/0 text-transparent transition-colors group-hover:bg-black/40 group-hover:text-amber-100">
          <Expand className="h-1/4 w-1/4" />
        </span>
      </button>
      {open && <PhotoLightbox src={resolved} nome={nome} onClose={() => setOpen(false)} />}
    </>
  )
}
