import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

interface StatCardProps {
  icon: LucideIcon
  label: string
  value: number
  to: string
}

export default function StatCard({ icon: Icon, label, value, to }: StatCardProps) {
  return (
    <Link
      to={to}
      className="flex min-w-[150px] flex-1 flex-col gap-3 rounded-xl border border-amber-900/30 bg-[#1b1712] px-5 py-4 transition-colors hover:border-amber-700/50 hover:bg-[#211b14]"
    >
      <div className="flex items-center justify-between">
        <Icon className="h-5 w-5 text-amber-500" />
        <span className="text-2xl font-semibold text-amber-100">{value}</span>
      </div>
      <span className="text-sm text-amber-100/60">{label}</span>
    </Link>
  )
}
