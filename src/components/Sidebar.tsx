import { NavLink } from 'react-router-dom'
import { Dices } from 'lucide-react'
import { NAV_SECTIONS } from '../nav'
import NextEventWidget from './NextEventWidget'

export default function Sidebar() {
  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-amber-900/30 bg-[#1b1712]">
      <div className="flex items-center gap-2 px-5 py-5 border-b border-amber-900/30">
        <Dices className="h-7 w-7 text-amber-500" />
        <div>
          <p className="text-sm font-semibold tracking-wide text-amber-100">MasterApp</p>
          <p className="text-xs text-amber-100/40">Compagno del Dungeon Master</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {NAV_SECTIONS.map(({ path, label, icon: Icon }) => (
            <li key={path}>
              <NavLink
                to={path}
                end={path === '/'}
                className={({ isActive }) =>
                  [
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                    isActive
                      ? 'bg-amber-600/15 text-amber-300 font-medium'
                      : 'text-amber-100/70 hover:bg-amber-900/20 hover:text-amber-100',
                  ].join(' ')
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <NextEventWidget />
    </aside>
  )
}
