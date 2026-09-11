import { User } from 'lucide-react'

interface AvatarProps {
  src?: string
  size?: number
}

export default function Avatar({ src, size = 44 }: AvatarProps) {
  const style = { width: size, height: size }
  if (src) {
    return (
      <img
        src={src}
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
