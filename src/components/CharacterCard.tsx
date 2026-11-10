import { Pencil, Trash2, User } from 'lucide-react'
import { useStoredImage } from '../hooks/useStoredImage'

interface CharacterCardProps {
  nome: string
  foto?: string
  /** Id di un'immagine salvata in IndexedDB (vedi store/imageStore.ts): se
   * presente ha la precedenza su `foto`. */
  fotoId?: string
  badge?: string
  subtitle?: string
  onClick?: () => void
  onEdit?: () => void
  onDelete?: () => void
}

export default function CharacterCard({
  nome,
  foto,
  fotoId,
  badge,
  subtitle,
  onClick,
  onEdit,
  onDelete,
}: CharacterCardProps) {
  const stored = useStoredImage(fotoId)
  const resolved = fotoId ? stored : foto
  return (
    <div
      onClick={onClick}
      className={[
        'group relative rounded-xl border border-amber-900/30 bg-[#1b1712] p-3 hover:border-amber-700/50',
        onClick ? 'cursor-pointer' : '',
      ].join(' ')}
    >
      {(onEdit || onDelete) && (
        <div className="absolute right-4 top-4 z-10 hidden gap-1 group-hover:flex">
          {onEdit && (
            <button
              onClick={(e) => {
                e.stopPropagation()
                onEdit()
              }}
              className="rounded-md bg-[#1b1712]/80 p-1.5 text-amber-100/70 hover:bg-amber-900/60 hover:text-amber-100"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
          {onDelete && (
            <button
              onClick={(e) => {
                e.stopPropagation()
                onDelete()
              }}
              className="rounded-md bg-[#1b1712]/80 p-1.5 text-amber-100/70 hover:bg-red-900/60 hover:text-red-200"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {badge && (
        <span className="absolute left-4 top-4 z-10 rounded-full bg-[#1b1712]/90 px-2 py-0.5 text-[10px] font-medium text-amber-300">
          {badge}
        </span>
      )}

      <div className="aspect-square w-full overflow-hidden rounded-lg border border-amber-900/30 bg-amber-900/10">
        {resolved ? (
          <img src={resolved} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-amber-100/25">
            <User className="h-1/3 w-1/3" />
          </div>
        )}
      </div>
      <h3 className="mt-3 truncate text-center font-medium text-amber-100">{nome}</h3>
      {subtitle && (
        <p className="truncate text-center text-xs text-amber-100/40">{subtitle}</p>
      )}
    </div>
  )
}
