import { Link } from 'react-router-dom'
import { CalendarClock, Clock, CalendarDays } from 'lucide-react'
import { useCollection } from '../store/useCollection'
import { useGameClock } from '../store/GameClockContext'
import { STORAGE_KEYS } from '../store/keys'
import type { Evento } from '../types'

export default function NextEventWidget() {
  const { items } = useCollection<Evento>(STORAGE_KEYS.eventi)
  const { clock, avanzaOra, avanzaGiorno } = useGameClock()

  const prossimo = [...items]
    .map((e) => ({ ...e, giornoNum: Number(e.giorno) || 0, oraNum: Number(e.ora) || 0 }))
    .filter(
      (e) => e.giornoNum > clock.giorno || (e.giornoNum === clock.giorno && e.oraNum >= clock.ora),
    )
    .sort((a, b) => a.giornoNum - b.giornoNum || a.oraNum - b.oraNum)[0]

  let distanza: string | null = null
  if (prossimo) {
    const giorniMancanti = prossimo.giornoNum - clock.giorno
    if (giorniMancanti === 0) {
      const oreMancanti = prossimo.oraNum - clock.ora
      distanza = oreMancanti <= 0 ? 'In corso' : `Tra ${oreMancanti} ${oreMancanti === 1 ? 'ora' : 'ore'}`
    } else if (giorniMancanti === 1) {
      distanza = 'Domani'
    } else {
      distanza = `Tra ${giorniMancanti} giorni`
    }
  }

  return (
    <div className="border-t border-amber-900/30 px-4 py-3">
      <Link
        to="/calendario"
        className="mb-2 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-amber-100/40 hover:text-amber-300"
      >
        <CalendarClock className="h-3 w-3" />
        Prossimo evento
      </Link>

      {prossimo ? (
        <div className="mb-2">
          <p className="truncate text-sm font-medium text-amber-100">{prossimo.titolo}</p>
          <p className="text-xs text-amber-400/70">{distanza}</p>
        </div>
      ) : (
        <p className="mb-2 text-xs text-amber-100/40">Nessun evento in programma</p>
      )}

      <p className="mb-2 text-[11px] text-amber-100/40">
        Giorno {clock.giorno} · Ore {String(clock.ora).padStart(2, '0')}:00
      </p>

      <div className="flex gap-1.5">
        <button
          onClick={() => avanzaOra(1)}
          className="flex flex-1 items-center justify-center gap-1 rounded-md border border-amber-900/40 px-2 py-1.5 text-xs text-amber-100/70 hover:bg-amber-900/20"
        >
          <Clock className="h-3 w-3" />
          +1 ora
        </button>
        <button
          onClick={() => avanzaGiorno(1)}
          className="flex flex-1 items-center justify-center gap-1 rounded-md border border-amber-900/40 px-2 py-1.5 text-xs text-amber-100/70 hover:bg-amber-900/20"
        >
          <CalendarDays className="h-3 w-3" />
          +1 giorno
        </button>
      </div>
    </div>
  )
}
