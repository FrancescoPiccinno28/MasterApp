import { useEffect, useRef, useState } from 'react'
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react'
import { EyeOff, Link2, Minus, Plus, X } from 'lucide-react'
import { nextSizeStep } from '../constants/mapSizes'
import { getCondizioneDef } from '../constants/conditions'
import { tokenDragChannel } from '../store/tokenDragChannel'
import { useStoredImage } from '../hooks/useStoredImage'
import type { MapToken, UnitaMisuraMappa } from '../types'

interface MapTokenViewProps {
  token: MapToken
  cell: number
  /** Offset (px, coordinate naturali dell'immagine) dell'angolo in alto a
   * sinistra della cella (0,0) della griglia: allinea la posizione del
   * token alla griglia quando questa è stata spostata per allinearla a una
   * griglia già disegnata sull'immagine di sfondo. */
  offsetX?: number
  offsetY?: number
  /** Fattore di zoom corrente della mappa: serve a convertire lo
   * spostamento del puntatore (in pixel reali sullo schermo) nelle unità
   * "naturali" della mappa mentre si trascina un token. */
  zoom?: number
  /** Quanto vale, nel mondo di gioco, il lato di una casella: usato per
   * mostrare la distanza mentre si trascina il token. */
  valoreLato?: number
  unitaMisura?: UnitaMisuraMappa
  icona?: string
  /** Id di un'immagine salvata in IndexedDB (vedi store/imageStore.ts): se
   * presente ha la precedenza su `icona`. */
  iconaId?: string
  interactive?: boolean
  /** Click su un token interattivo: apre il menu del token (scheda,
   * nascondi, condizioni) nella posizione dello schermo indicata. */
  onTokenMenu?: (clientX: number, clientY: number) => void
  onRemove?: (tokenId: string) => void
  onResize?: (tokenId: string, dimensione: number) => void
  onMove?: (tokenId: string, col: number, row: number) => void
  /** Solo per token di tipo 'tunnel': apre la scelta della mappa collegata.
   * Il click normale sul tunnel passa invece direttamente a quella mappa
   * (gestito da chi passa `onTokenMenu`), quindi serve un'azione separata
   * per cambiare o impostare il collegamento. */
  onEditLink?: () => void
}

// Sotto questa soglia (in pixel schermo) un trascinamento viene considerato
// un click, non un drag: evita di aprire il menu del token dopo un piccolo
// movimento accidentale.
const DRAG_THRESHOLD_PX = 4

// Se sullo schermo spettatore non arriva alcun aggiornamento "in diretta"
// per questo tempo, l'override live viene rimosso comunque (es. il
// messaggio di fine trascinamento è andato perso): evita che un token
// resti bloccato nella posizione "in volo".
const LIVE_OVERRIDE_TIMEOUT_MS = 1500

// Opacita' (0 = del tutto trasparente, 1 = del tutto opaco/nessuna
// trasparenza) di un token nascosto, mostrata SOLO sulla schermata del
// presentatore (sullo spettatore il token nascosto non viene proprio
// renderizzato). Modifica questo numero per regolare manualmente quanto
// un token nascosto risulta "sbiadito" rispetto a uno normale.
const HIDDEN_TOKEN_OPACITY = 0.7

/**
 * Rappresentazione di un token sulla mappa (icona nella sua cella, o più
 * celle per creature grandi). È trascinabile col puntatore ovunque venga
 * fornito `onMove` — il token segue il cursore in tempo reale durante il
 * trascinamento (con una riga che indica la distanza percorsa, se è
 * impostato `valoreLato`), non solo al rilascio, e lo stesso movimento "in
 * diretta" è visibile anche sull'altra finestra (presentatore/spettatore)
 * tramite un canale condiviso. In modalità interattiva (editor del
 * presentatore) il click apre il menu del token (scheda, nascondi dallo
 * spettatore, condizioni). Un token nascosto dallo spettatore non viene
 * renderizzato affatto sulla schermata di sola lettura, mentre sul
 * presentatore resta visibile e anzi evidenziato (per non perderlo di
 * vista mentre lo si gestisce). Le eventuali condizioni attive (avvelenato,
 * prono, ecc.) compaiono come piccoli badge sopra il token, su entrambe le
 * schermate.
 */
export default function MapTokenView({
  token,
  cell,
  offsetX = 0,
  offsetY = 0,
  zoom = 1,
  valoreLato,
  unitaMisura = 'ft',
  icona,
  iconaId,
  interactive = false,
  onTokenMenu,
  onRemove,
  onResize,
  onMove,
  onEditLink,
}: MapTokenViewProps) {
  const canOpenMenu = interactive && !!onTokenMenu
  const storedIcona = useStoredImage(iconaId)
  const iconaRisolta = iconaId ? storedIcona : icona

  const dimensione = token.dimensione ?? 1
  const size = cell * dimensione
  const isCreatura = token.tipo !== 'oggetto' && token.tipo !== 'tunnel'

  const [dragOffset, setDragOffset] = useState<{ x: number; y: number } | null>(null)
  const dragStart = useRef<{ x: number; y: number } | null>(null)
  const didDrag = useRef(false)

  const [liveOverride, setLiveOverride] = useState<{ left: number; top: number } | null>(null)
  const liveOverrideTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Un token più piccolo di una casella intera (es. taglia Minuscola) va
  // centrato al suo interno, non ancorato all'angolo in alto a sinistra.
  const centering = size < cell ? (cell - size) / 2 : 0
  const baseLeft = offsetX + token.col * cell + centering
  const baseTop = offsetY + token.row * cell + centering
  const isDragging = dragOffset !== null

  // Ascolta la posizione "in volo" trasmessa da un'altra finestra (es. il
  // presentatore) mentre trascina questo stesso token, così il movimento
  // appare fluido anche qui e non solo al rilascio. Ignora i messaggi
  // mentre sto trascinando io stesso questo token in questa finestra.
  useEffect(() => {
    const clearOverrideTimeout = () => {
      if (liveOverrideTimeout.current) {
        clearTimeout(liveOverrideTimeout.current)
        liveOverrideTimeout.current = null
      }
    }
    const unsubscribe = tokenDragChannel.subscribe((msg) => {
      if (msg.tokenId !== token.id || dragStart.current) return
      clearOverrideTimeout()
      if (msg.type === 'move') {
        setLiveOverride({ left: msg.leftPx, top: msg.topPx })
        liveOverrideTimeout.current = setTimeout(() => {
          setLiveOverride(null)
        }, LIVE_OVERRIDE_TIMEOUT_MS)
      } else {
        setLiveOverride(null)
      }
    })
    return () => {
      clearOverrideTimeout()
      unsubscribe()
    }
  }, [token.id])

  const canDrag = !!onMove

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!canDrag) return
    e.stopPropagation()
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
    dragStart.current = { x: e.clientX, y: e.clientY }
    didDrag.current = false
    setDragOffset({ x: 0, y: 0 })
  }

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragStart.current) return
    const dxScreen = e.clientX - dragStart.current.x
    const dyScreen = e.clientY - dragStart.current.y
    if (Math.abs(dxScreen) > DRAG_THRESHOLD_PX || Math.abs(dyScreen) > DRAG_THRESHOLD_PX) {
      didDrag.current = true
    }
    const dxNatural = dxScreen / zoom
    const dyNatural = dyScreen / zoom
    setDragOffset({ x: dxNatural, y: dyNatural })
    // Trasmetti la posizione "in volo" alla schermata spettatore, così il
    // movimento risulta fluido anche lì e non solo al rilascio.
    tokenDragChannel.send({
      type: 'move',
      tokenId: token.id,
      leftPx: baseLeft + dxNatural,
      topPx: baseTop + dyNatural,
    })
  }

  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragStart.current) return
    const dxScreen = e.clientX - dragStart.current.x
    const dyScreen = e.clientY - dragStart.current.y
    const dxNatural = dxScreen / zoom
    const dyNatural = dyScreen / zoom

    if (didDrag.current && onMove) {
      // L'offset della griglia sposta l'intero reticolo, ma non deve
      // influenzare a quale casella (col/row) corrisponde una posizione:
      // va quindi sottratto prima di dividere per la dimensione della cella.
      const newCol = Math.max(0, Math.round((baseLeft + dxNatural - offsetX - centering) / cell))
      const newRow = Math.max(0, Math.round((baseTop + dyNatural - offsetY - centering) / cell))
      if (newCol !== token.col || newRow !== token.row) {
        onMove(token.id, newCol, newRow)
      }
    }

    tokenDragChannel.send({ type: 'end', tokenId: token.id })
    dragStart.current = null
    setDragOffset(null)
  }

  const handleClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (didDrag.current) {
      // Era un trascinamento, non un click: non aprire il menu.
      didDrag.current = false
      return
    }
    onTokenMenu?.(e.clientX, e.clientY)
  }

  // Un token nascosto dallo spettatore non va renderizzato affatto sulla
  // schermata di sola lettura; sul presentatore resta visibile.
  if (!interactive && token.nascosto) {
    return null
  }

  const isOverriding = isDragging || liveOverride !== null
  const left = isDragging ? baseLeft + dragOffset.x : liveOverride ? liveOverride.left : baseLeft
  const top = isDragging ? baseTop + dragOffset.y : liveOverride ? liveOverride.top : baseTop
  const condizioni = token.condizioni ?? []

  // Spostamento rispetto alla posizione di riposo (baseLeft/baseTop), sia
  // che il trascinamento sia in corso qui (dragOffset) sia che arrivi "in
  // diretta" da un'altra finestra (liveOverride): il token persistito non
  // cambia finché il trascinamento non termina, quindi baseLeft/baseTop
  // restano la posizione di partenza valida in entrambi i casi. Questo
  // permette di mostrare il righello della distanza anche sulla finestra
  // che NON sta trascinando (es. lo schermo spettatore mentre il DM sposta
  // il token sul presentatore, e viceversa).
  const activeOffset = isDragging
    ? dragOffset
    : liveOverride
      ? { x: liveOverride.left - baseLeft, y: liveOverride.top - baseTop }
      : null

  // Distanza percorsa durante il trascinamento (in caselle, convertita
  // nell'unità di misura configurata sulla mappa), da mostrare accanto a
  // una riga che va dalla posizione di partenza a quella attuale.
  const showRuler = !!activeOffset && !!valoreLato && (activeOffset.x !== 0 || activeOffset.y !== 0)
  const distanzaCaselle = showRuler ? Math.hypot(activeOffset!.x, activeOffset!.y) / cell : 0
  const distanzaValore = showRuler ? Math.round(distanzaCaselle * (valoreLato as number) * 10) / 10 : 0
  const distanzaLabel = `${distanzaValore} ${unitaMisura === 'm' ? 'm' : 'ft'}`

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onClick={canOpenMenu ? handleClick : undefined}
      title={token.nome}
      className={[
        'group absolute transition-[left,top,width,height] duration-200 ease-out',
        canDrag ? 'cursor-grab touch-none select-none active:cursor-grabbing' : '',
        canOpenMenu ? 'cursor-pointer' : '',
      ].join(' ')}
      style={{
        left,
        top,
        width: size,
        height: size,
        transition: isOverriding ? 'none' : undefined,
        zIndex: isOverriding ? 30 : undefined,
      }}
    >
      {/* Riga della distanza mentre si trascina: dalla posizione di
          partenza (dove il dito/cursore ha iniziato) fino al centro
          attuale del token. */}
      {showRuler && (
        <svg
          className="pointer-events-none absolute overflow-visible"
          style={{ left: size / 2, top: size / 2, width: 1, height: 1 }}
        >
          <line
            x1={0}
            y1={0}
            x2={-activeOffset!.x}
            y2={-activeOffset!.y}
            stroke="rgba(251,191,36,0.9)"
            strokeWidth={3}
            strokeDasharray="6 5"
          />
          <circle cx={-activeOffset!.x} cy={-activeOffset!.y} r={6} fill="rgba(251,191,36,0.9)" />
          <text
            x={-activeOffset!.x / 2}
            y={-activeOffset!.y / 2 - 16}
            textAnchor="middle"
            fontSize={26}
            fontWeight={700}
            fill="#fde68a"
            stroke="#1b1712"
            strokeWidth={4}
            paintOrder="stroke"
          >
            {distanzaLabel}
          </text>
        </svg>
      )}

      {/* Badge delle condizioni e dell'indicatore "nascosto": vanno fuori
          dalla forma vera e propria del token (che sotto ha overflow
          hidden per ritagliare l'icona nel cerchio/quadrato), altrimenti
          verrebbero ritagliati anziché sporgere sopra di essa. */}
      {condizioni.length > 0 && (
        <div className="pointer-events-none absolute -top-6 left-1/2 z-20 flex -translate-x-1/2 gap-1">
          {condizioni.map((c) => {
            const def = getCondizioneDef(c.id)
            if (!def) return null
            const Icon = def.icon
            return (
              <div
                key={c.id}
                title={def.label + (c.id === 'esausto' ? ` (livello ${c.livello ?? 1})` : '')}
                className="relative flex h-5 w-5 items-center justify-center rounded-full bg-[#1b1712] ring-1 ring-black/80"
              >
                <Icon className="h-3 w-3 text-amber-200" />
                {c.id === 'esausto' && (
                  <span className="absolute -bottom-1 -right-1 flex h-3 w-3 items-center justify-center rounded-full bg-amber-600 text-[8px] font-bold leading-none text-[#1b1712]">
                    {c.livello ?? 1}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      )}

      {interactive && token.nascosto && (
        <div
          title="Nascosto dallo schermo spettatore"
          className="absolute -left-2 -top-2 z-20 flex h-5 w-5 items-center justify-center rounded-full bg-sky-500 text-white ring-2 ring-[#14110f]"
        >
          <EyeOff className="h-3 w-3" />
        </div>
      )}

      {interactive && onRemove && (
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation()
            onRemove(token.id)
          }}
          className="absolute -right-2 -top-2 z-20 hidden h-5 w-5 items-center justify-center rounded-full bg-red-600 text-white ring-2 ring-[#14110f] group-hover:flex"
        >
          <X className="h-3 w-3" />
        </button>
      )}

      {interactive && onEditLink && (
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation()
            onEditLink()
          }}
          title="Scegli la mappa collegata"
          className="absolute -left-2 -bottom-2 z-20 hidden h-5 w-5 items-center justify-center rounded-full bg-[#1b1712] text-amber-100/80 ring-2 ring-[#14110f] hover:bg-amber-900/60 group-hover:flex"
        >
          <Link2 className="h-3 w-3" />
        </button>
      )}

      {interactive && onResize && (
        <div className="absolute -bottom-2 left-1/2 z-20 hidden -translate-x-1/2 items-center gap-1 group-hover:flex">
          <button
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation()
              onResize(token.id, nextSizeStep(dimensione, -1))
            }}
            title="Riduci taglia"
            className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1b1712] text-amber-100/80 ring-2 ring-[#14110f] hover:bg-amber-900/60"
          >
            <Minus className="h-3 w-3" />
          </button>
          <button
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation()
              onResize(token.id, nextSizeStep(dimensione, 1))
            }}
            title="Aumenta taglia"
            className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1b1712] text-amber-100/80 ring-2 ring-[#14110f] hover:bg-amber-900/60"
          >
            <Plus className="h-3 w-3" />
          </button>
        </div>
      )}

      <div
        className={[
          'relative flex h-full w-full items-center justify-center overflow-hidden border bg-[#1b1712]/80 shadow-lg',
          isCreatura ? 'rounded-full' : 'rounded-md',
          interactive && token.nascosto
            ? 'border-sky-400 outline outline-2 -outline-offset-1 outline-sky-400/90'
            : token.tipo === 'tunnel'
              ? 'border-violet-400 outline outline-2 -outline-offset-1 outline-violet-400/80'
              : 'border-amber-500/60 outline outline-1 -outline-offset-1 outline-black/80',
        ].join(' ')}
        style={{ opacity: interactive && token.nascosto ? HIDDEN_TOKEN_OPACITY : undefined }}
      >
        {iconaRisolta ? (
          <img src={iconaRisolta} alt={token.nome} className="h-full w-full object-cover" draggable={false} />
        ) : (
          <span className="px-1 text-center text-[10px] font-medium leading-tight text-amber-100">
            {token.nome}
          </span>
        )}
        {/* Un tunnel mostra come icona la miniatura della mappa collegata:
            miniature di mappe diverse possono sembrarsi molto, quindi il
            nome va scritto direttamente sul token (non solo nel tooltip),
            così si distingue a colpo d'occhio anche senza aprirlo. */}
        {token.tipo === 'tunnel' && (
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-black/75 px-1 text-center font-semibold leading-tight text-violet-100"
            style={{ fontSize: Math.max(8, Math.min(size * 0.16, 12)) }}
          >
            {token.nome}
          </div>
        )}
      </div>
    </div>
  )
}
