import { useState } from 'react'
import { ChevronLeft, ChevronRight, Folder, Minus, Plus, ScrollText, Skull, SkipForward, Swords, Trash2, X, XCircle } from 'lucide-react'
import Avatar from './Avatar'
import { PgCombatStats, PngCombatStats, MostroCombatStats } from './QuickViews'
import type { Combattimento, GruppoIncontri, Incontro, Mappa, MapToken, Mostro, Pg, Png } from '../types'

interface CombatSidebarProps {
  mappa: Mappa
  pgs: Pg[]
  pngs: Png[]
  mostri: Mostro[]
  incontri: Incontro[]
  gruppiIncontri: GruppoIncontri[]
  resolveIcona: (token: MapToken) => { foto?: string; fotoId?: string }
  onClose: () => void
  onAddPartecipante: (tokenId: string) => void
  onAddIncontro: (incontroId: string) => void
  onRemovePartecipante: (tokenId: string) => void
  onSetIniziativa: (tokenId: string, value: number) => void
  onAdjustHp: (tokenId: string, delta: number) => void
  onSetHpAttuali: (tokenId: string, value: number) => void
  onStart: () => void
  onNextTurn: () => void
  onEndCombat: () => void
}

function getScheda(token: MapToken, pgs: Pg[], pngs: Png[], mostri: Mostro[]) {
  if (!token.refId) return null
  if (token.tipo === 'pg') {
    const item = pgs.find((p) => p.id === token.refId)
    return item ? ({ tipo: 'pg' as const, item }) : null
  }
  if (token.tipo === 'png') {
    const item = pngs.find((p) => p.id === token.refId)
    return item ? ({ tipo: 'png' as const, item }) : null
  }
  if (token.tipo === 'mostro') {
    const item = mostri.find((m) => m.id === token.refId)
    return item ? ({ tipo: 'mostro' as const, item }) : null
  }
  return null
}

/**
 * Barra laterale a sinistra per gestire un incontro: si apre cliccando la
 * spada nel menu di un token. In fase di preparazione permette di aggiungere
 * i partecipanti e segnare la loro iniziativa; una volta avviato il
 * combattimento mostra l'ordine dei turni con i controlli per gli hp e un
 * bottone per aprire la scheda di ciascuno "a tendina" qui dentro, senza
 * coprire la mappa con un modale a tutto schermo.
 */
export default function CombatSidebar({
  mappa,
  pgs,
  pngs,
  mostri,
  incontri,
  gruppiIncontri,
  resolveIcona,
  onClose,
  onAddPartecipante,
  onAddIncontro,
  onRemovePartecipante,
  onSetIniziativa,
  onAdjustHp,
  onSetHpAttuali,
  onStart,
  onNextTurn,
  onEndCombat,
}: CombatSidebarProps) {
  const [schedaApertaId, setSchedaApertaId] = useState<string | null>(null)
  const [incontriGroupId, setIncontriGroupId] = useState<string | null>(null)

  const combattimento: Combattimento = mappa.combattimento ?? {
    attivo: false,
    partecipanti: [],
    ordine: [],
    turnoIndex: 0,
  }

  const partecipantiOrdinati = combattimento.attivo
    ? combattimento.ordine
        .map((id) => combattimento.partecipanti.find((p) => p.tokenId === id))
        .filter((p): p is Combattimento['partecipanti'][number] => !!p)
    : combattimento.partecipanti

  const idCorrente = combattimento.attivo ? combattimento.ordine[combattimento.turnoIndex] : undefined

  // Un tunnel non è una creatura/oggetto da tracciare in combattimento:
  // serve solo a passare a un'altra mappa, quindi non va proposto qui.
  const tokenNonAggiunti = mappa.tokens.filter(
    (t) => t.tipo !== 'tunnel' && !combattimento.partecipanti.some((p) => p.tokenId === t.id),
  )

  // Esplorazione a cartelle degli incontri: incontriGroupId null = radice.
  const incontriSubGroups = gruppiIncontri.filter((g) => (g.parentId ?? null) === incontriGroupId)
  const incontriQui = incontri.filter((i) => (i.gruppoId ?? null) === incontriGroupId)
  const currentIncontriGroup = gruppiIncontri.find((g) => g.id === incontriGroupId)

  return (
    <aside className="flex w-80 shrink-0 flex-col overflow-y-auto border-r border-amber-900/30 bg-[#1b1712]">
      <div className="flex items-center justify-between border-b border-amber-900/30 p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-100">
          <Swords className="h-4 w-4" />
          Combattimento
        </h3>
        <button
          onClick={onClose}
          className="rounded-md p-1 text-amber-100/50 hover:bg-amber-900/30 hover:text-amber-100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {combattimento.attivo && (
        <div className="flex items-center gap-2 border-b border-amber-900/30 p-3">
          <button
            onClick={onNextTurn}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-amber-600 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500"
          >
            <SkipForward className="h-4 w-4" />
            Turno successivo
          </button>
          <button
            onClick={onEndCombat}
            title="Termina combattimento"
            className="flex items-center justify-center rounded-lg bg-[#14110f] p-2 text-amber-100/60 ring-1 ring-amber-900/40 hover:bg-red-900/40 hover:text-red-200"
          >
            <XCircle className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="flex-1 space-y-2 p-3">
        {partecipantiOrdinati.length === 0 && (
          <p className="text-xs text-amber-100/40">
            Nessun partecipante. Clicca la spada su un token, oppure aggiungine uno qui sotto.
          </p>
        )}

        {partecipantiOrdinati.map((p) => {
          const token = mappa.tokens.find((t) => t.id === p.tokenId)
          if (!token) return null
          const icona = resolveIcona(token)
          const scheda = getScheda(token, pgs, pngs, mostri)
          const isCurrent = token.id === idCorrente
          const schedaAperta = schedaApertaId === token.id

          return (
            <div
              key={token.id}
              className={[
                'rounded-lg border p-2',
                isCurrent ? 'border-amber-500 bg-amber-900/20' : 'border-amber-900/30 bg-[#14110f]',
              ].join(' ')}
            >
              <div className="flex items-center gap-2">
                <Avatar src={icona.foto} fotoId={icona.fotoId} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-amber-100">{token.nome}</p>
                  {combattimento.attivo ? (
                    <p className="text-[11px] text-amber-100/40">Iniziativa {p.iniziativa}</p>
                  ) : (
                    <label className="flex items-center gap-1.5 text-[11px] text-amber-100/50">
                      Iniziativa
                      <input
                        type="number"
                        value={p.iniziativa}
                        onChange={(e) => onSetIniziativa(token.id, Number(e.target.value) || 0)}
                        className="w-14 rounded-md border border-amber-900/40 bg-[#1b1712] px-1.5 py-0.5 text-xs text-amber-100 outline-none focus:border-amber-600"
                      />
                    </label>
                  )}
                </div>
                <button
                  onClick={() => onRemovePartecipante(token.id)}
                  title="Rimuovi dal combattimento"
                  className="rounded-md p-1 text-amber-100/40 hover:bg-red-900/30 hover:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-2 flex items-center gap-2">
                <div className="flex flex-1 items-center gap-1">
                  <button
                    onClick={(e) => onAdjustHp(token.id, e.shiftKey ? -5 : -1)}
                    title="Diminuisci hp (Maiusc = 5)"
                    className="flex h-6 w-6 items-center justify-center rounded-md bg-[#1b1712] text-amber-100/70 ring-1 ring-amber-900/40 hover:bg-red-900/40"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <input
                    type="number"
                    value={p.hpAttuali ?? 0}
                    onChange={(e) => onSetHpAttuali(token.id, Number(e.target.value) || 0)}
                    className="w-14 rounded-md border border-amber-900/40 bg-[#1b1712] px-1.5 py-0.5 text-center text-xs text-amber-100 outline-none focus:border-amber-600"
                  />
                  {typeof p.hpMassimi === 'number' && (
                    <span className="text-[11px] text-amber-100/40">/ {p.hpMassimi}</span>
                  )}
                  <button
                    onClick={(e) => onAdjustHp(token.id, e.shiftKey ? 5 : 1)}
                    title="Aumenta hp (Maiusc = 5)"
                    className="flex h-6 w-6 items-center justify-center rounded-md bg-[#1b1712] text-amber-100/70 ring-1 ring-amber-900/40 hover:bg-emerald-900/40"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
                {scheda && (
                  <button
                    onClick={() => setSchedaApertaId(schedaAperta ? null : token.id)}
                    title="Apri scheda"
                    className={[
                      'flex items-center gap-1 rounded-md px-2 py-1 text-[11px]',
                      schedaAperta ? 'bg-amber-900/40 text-amber-200' : 'text-amber-100/60 hover:bg-amber-900/30',
                    ].join(' ')}
                  >
                    <ScrollText className="h-3.5 w-3.5" />
                    Scheda
                  </button>
                )}
              </div>

              {schedaAperta && scheda && (
                <div className="mt-2 border-t border-amber-900/20 pt-2">
                  {scheda.tipo === 'pg' && <PgCombatStats item={scheda.item} />}
                  {scheda.tipo === 'png' && <PngCombatStats item={scheda.item} />}
                  {scheda.tipo === 'mostro' && <MostroCombatStats item={scheda.item} />}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {!combattimento.attivo && (
        <div className="border-t border-amber-900/30 p-3">
          {(gruppiIncontri.length > 0 || incontri.length > 0) && (
            <div className="mb-3 max-h-40 space-y-1 overflow-y-auto">
              <p className="mb-1 text-[11px] uppercase tracking-wide text-amber-100/40">Aggiungi incontro</p>
              {incontriGroupId !== null && (
                <button
                  onClick={() => setIncontriGroupId(currentIncontriGroup?.parentId ?? null)}
                  className="flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-xs text-amber-100/50 hover:bg-amber-900/20"
                >
                  <ChevronLeft className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{currentIncontriGroup?.nome ?? 'Root'}</span>
                </button>
              )}
              {incontriSubGroups.map((g) => (
                <button
                  key={g.id}
                  onClick={() => setIncontriGroupId(g.id)}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-amber-100/70 hover:bg-amber-900/20"
                >
                  <Folder className="h-4 w-4 shrink-0 text-amber-600/70" />
                  <span className="truncate">{g.nome}</span>
                  <ChevronRight className="ml-auto h-3.5 w-3.5 shrink-0" />
                </button>
              ))}
              {incontriQui.map((inc) => (
                <button
                  key={inc.id}
                  onClick={() => onAddIncontro(inc.id)}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-amber-100/70 hover:bg-amber-900/20"
                >
                  <Skull className="h-4 w-4 shrink-0 text-amber-100/40" />
                  <span className="truncate">{inc.nome}</span>
                  <Plus className="ml-auto h-3.5 w-3.5 shrink-0" />
                </button>
              ))}
            </div>
          )}

          {tokenNonAggiunti.length > 0 && (
            <div className="mb-3 max-h-40 space-y-1 overflow-y-auto">
              <p className="mb-1 text-[11px] uppercase tracking-wide text-amber-100/40">Aggiungi token</p>
              {tokenNonAggiunti.map((t) => (
                <button
                  key={t.id}
                  onClick={() => onAddPartecipante(t.id)}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-amber-100/70 hover:bg-amber-900/20"
                >
                  <Avatar src={resolveIcona(t).foto} fotoId={resolveIcona(t).fotoId} size={24} />
                  <span className="truncate">{t.nome}</span>
                  <Plus className="ml-auto h-3.5 w-3.5 shrink-0" />
                </button>
              ))}
            </div>
          )}
          <button
            onClick={onStart}
            disabled={combattimento.partecipanti.length === 0}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-600 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Swords className="h-4 w-4" />
            Avvia combattimento
          </button>
        </div>
      )}
    </aside>
  )
}
