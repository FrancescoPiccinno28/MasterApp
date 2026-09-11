import { Link } from 'react-router-dom'
import { ScrollText, Users, MapPin, Swords, Sparkles, StickyNote, BookOpen } from 'lucide-react'
import StatCard from '../components/StatCard'
import { useCollection } from '../store/useCollection'
import { STORAGE_KEYS } from '../store/keys'
import type { Quest, DiarioEntry, Pg, Png, Luogo, OggettoArma, Incantesimo, Appunto } from '../types'

const STATO_STYLE: Record<string, string> = {
  attiva: 'bg-emerald-500/15 text-emerald-300',
  completata: 'bg-sky-500/15 text-sky-300',
  fallita: 'bg-red-500/15 text-red-300',
  in_pausa: 'bg-amber-500/15 text-amber-300',
}

export default function Panoramica() {
  const { items: quest } = useCollection<Quest>(STORAGE_KEYS.quest)
  const { items: diario } = useCollection<DiarioEntry>(STORAGE_KEYS.diario)
  const { items: pg } = useCollection<Pg>(STORAGE_KEYS.pg)
  const { items: png } = useCollection<Png>(STORAGE_KEYS.png)
  const { items: luoghi } = useCollection<Luogo>(STORAGE_KEYS.luoghi)
  const { items: oggetti } = useCollection<OggettoArma>(STORAGE_KEYS.oggetti)
  const { items: incantesimi } = useCollection<Incantesimo>(STORAGE_KEYS.incantesimi)
  const { items: appunti } = useCollection<Appunto>(STORAGE_KEYS.appunti)

  const questAttive = [...quest]
    .filter((q) => q.stato === 'attiva')
    .sort((a, b) => b.dataAggiornamento.localeCompare(a.dataAggiornamento))
    .slice(0, 5)

  const ultimeVociDiario = [...diario]
    .sort((a, b) => b.dataAggiornamento.localeCompare(a.dataAggiornamento))
    .slice(0, 5)

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-amber-100">Panoramica</h1>
        <p className="mt-1 text-sm text-amber-100/50">
          Il riassunto di ciò che sta accadendo nella tua campagna.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <StatCard icon={ScrollText} label="Quest" value={quest.length} to="/quest" />
        <StatCard icon={Users} label="PG / PNG" value={pg.length + png.length} to="/personaggi" />
        <StatCard icon={MapPin} label="Luoghi" value={luoghi.length} to="/luoghi" />
        <StatCard icon={Swords} label="Oggetti e Armi" value={oggetti.length} to="/oggetti-armi" />
        <StatCard icon={Sparkles} label="Incantesimi" value={incantesimi.length} to="/incantesimi" />
        <StatCard icon={StickyNote} label="Appunti" value={appunti.length} to="/appunti" />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-amber-900/30 bg-[#1b1712] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-medium text-amber-100">
              <ScrollText className="h-4 w-4 text-amber-500" />
              Missioni attive
            </h2>
            <Link to="/quest" className="text-xs text-amber-500 hover:text-amber-400">
              Vedi tutte
            </Link>
          </div>

          {questAttive.length === 0 ? (
            <p className="py-6 text-center text-sm text-amber-100/40">
              Nessuna missione attiva al momento.
            </p>
          ) : (
            <ul className="space-y-3">
              {questAttive.map((q) => (
                <li key={q.id} className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-amber-100">{q.titolo}</p>
                    {q.obiettivi && (
                      <p className="line-clamp-1 text-xs text-amber-100/40">{q.obiettivi}</p>
                    )}
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${STATO_STYLE[q.stato] ?? ''}`}
                  >
                    Attiva
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-amber-900/30 bg-[#1b1712] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-medium text-amber-100">
              <BookOpen className="h-4 w-4 text-amber-500" />
              Ultime voci di diario
            </h2>
            <Link to="/diario" className="text-xs text-amber-500 hover:text-amber-400">
              Vedi tutte
            </Link>
          </div>

          {ultimeVociDiario.length === 0 ? (
            <p className="py-6 text-center text-sm text-amber-100/40">
              Nessuna voce di diario ancora.
            </p>
          ) : (
            <ul className="space-y-3">
              {ultimeVociDiario.map((d) => (
                <li key={d.id}>
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate text-sm font-medium text-amber-100">{d.titolo}</p>
                    {d.data && <span className="shrink-0 text-xs text-amber-100/40">{d.data}</span>}
                  </div>
                  {d.contenuto && (
                    <p className="line-clamp-1 text-xs text-amber-100/40">{d.contenuto}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
