import { User } from 'lucide-react'
import { useStoredImage } from '../hooks/useStoredImage'

interface AvatarProps {
  src?: string
  /** Id di un'immagine salvata in IndexedDB (vedi store/imageStore.ts): se
   * presente ha la precedenza su `src`. */
  fotoId?: string
  size?: number
}

export default function Avatar({ src, fotoId, size = 44 }: AvatarProps) {
  const stored = useStoredImage(fotoId)
  const resolved = fotoId ? stored : src
  const style = { width: size, height: size }
  if (resolved) {
    return (
      <img
        src={resolved}
        alt=""
        style={style}
        className="shrink-0 rounded-full border border-amber-900/40 object-cover"
      />
    )
  }
  return (
    <div
      style={style}
      className="flex shrink-0 items-center justify-center rounded-full border border-amber-900/40 bg-amber-900/20 text-amber-100/40"
    >
      <User style={{ width: size * 0.5, height: size * 0.5 }} />
    </div>
  )
}
