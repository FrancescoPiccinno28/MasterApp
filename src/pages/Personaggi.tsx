import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import PgSection from './Pg'
import PngSection from './Png'

type Tab = 'pg' | 'png'

export default function Personaggi() {
  const [searchParams] = useSearchParams()
  const [tab, setTab] = useState<Tab>(() =>
    searchParams.get('tab') === 'png' ? 'png' : 'pg',
  )

  useEffect(() => {
    const t = searchParams.get('tab')
    if (t === 'pg' || t === 'png') setTab(t)
  }, [searchParams])

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-amber-100">PG / PNG</h1>
        <p className="mt-1 text-sm text-amber-100/50">
          I personaggi giocanti e i personaggi non giocanti della campagna.
        </p>
      </div>

      <div className="mb-6 flex w-fit gap-1 rounded-lg border border-amber-900/30 bg-[#1b1712] p-1">
        <button
          onClick={() => setTab('pg')}
          className={[
            'rounded-md px-4 py-1.5 text-sm transition-colors',
            tab === 'pg'
              ? 'bg-amber-600 font-medium text-[#1b1712]'
              : 'text-amber-100/60 hover:text-amber-100',
          ].join(' ')}
        >
          Personaggi Giocanti
        </button>
        <button
          onClick={() => setTab('png')}
          className={[
            'rounded-md px-4 py-1.5 text-sm transition-colors',
            tab === 'png'
              ? 'bg-amber-600 font-medium text-[#1b1712]'
              : 'text-amber-100/60 hover:text-amber-100',
          ].join(' ')}
        >
          Personaggi Non Giocanti
        </button>
      </div>

      {tab === 'pg' ? <PgSection /> : <PngSection />}
    </div>
  )
}
