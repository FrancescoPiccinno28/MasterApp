import { useEffect, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { useCollection } from '../store/useCollection'
import { STORAGE_KEYS } from '../store/keys'
import { useSpectatorPresentazione } from '../store/spectatorChannel'
import { useImageNaturalSize } from '../hooks/useImageSize'
import { useMappaImage } from '../hooks/useMappaImage'
import { usePinchZoom } from '../hooks/usePinchZoom'
import MapGridOverlay from '../components/MapGridOverlay'
import MapTokenView from '../components/MapTokenView'
import TurnOrderStrip from '../components/TurnOrderStrip'
import FogOverlay from '../components/FogOverlay'
import ShapeOverlay from '../components/ShapeOverlay'
import LaserDot from '../components/LaserDot'
import RadarPing, { RADAR_PING_TOTAL_MS } from '../components/RadarPing'
import { overlayChannel, OVERLAY_FADE_MS } from '../store/overlayChannel'
import type { OverlayMessage } from '../store/overlayChannel'
import { laserChannel } from '../store/laserChannel'
import { fogChannel } from '../store/fogChannel'
import { resolveTokenIcona } from '../utils/mapTokens'
import type { FogStroke, LoadingCard, Mappa, Mostro, OggettoMappa, Pg, Png } from '../types'

/**
 * Schermata "spettatore": pensata per essere aperta a schermo intero su un
 * secondo monitor. Non mostra MAI la sidebar o i controlli del presentatore
 * (niente griglia, palette, schede pg/png/mostro). Di default gira uno
 * slideshow casuale di Loading Cards con una rotella di caricamento; quando
 * il presentatore sceglie di "presentare" una foto o una mappa, questa
 * sostituisce lo slideshow a schermo intero finché non viene fermata. I
 * token possono essere trascinati anche da qui: lo spostamento si riflette
 * in tempo reale sia sull'altro schermo sia su questo, in entrambe le
 * direzioni. La vista mappa supporta lo zoom a pizzico, in modo indipendente
 * da quello del presentatore.
 */
export default function SpectatorView() {
  const { items: cards } = useCollection<LoadingCard>(STORAGE_KEYS.loadingCards)
  const { items: mappe, update: updateMappa } = useCollection<Mappa>(STORAGE_KEYS.mappe)
  const { items: pgs } = useCollection<Pg>(STORAGE_KEYS.pg)
  const { items: pngs } = useCollection<Png>(STORAGE_KEYS.png)
  const { items: mostri } = useCollection<Mostro>(STORAGE_KEYS.mostri)
  const { items: oggettiMappa } = useCollection<OggettoMappa>(STORAGE_KEYS.oggettiMappa)
  const presentazione = useSpectatorPresentazione()
  const [activeIndex, setActiveIndex] = useState(0)
  const { zoom, ref: scrollRef, resetZoom } = usePinchZoom({ min: 0.25, max: 4 })
  const [liveOverlay, setLiveOverlay] = useState<
    (Extract<OverlayMessage, { type: 'draw' }> & { fading?: boolean }) | null
  >(null)
  const [laserPos, setLaserPos] = useState<{ x: number; y: number } | null>(null)
  const [pings, setPings] = useState<{ id: string; x: number; y: number }[]>([])
  const [liveFogStroke, setLiveFogStroke] = useState<FogStroke | null>(null)
  const overlayFadeTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Overlay d'area e puntatore laser sono effimeri (nessuna persistenza):
  // arrivano dal presentatore in tempo reale via BroadcastChannel, esattamente
  // come il trascinamento "in diretta" dei token. Al rilascio il presentatore
  // manda 'fade': la forma resta ferma ma si dissolve gradualmente invece di
  // sparire di colpo, prima di essere rimossa del tutto.
  useEffect(() => {
    return overlayChannel.subscribe((msg) => {
      if (msg.type === 'draw') {
        if (overlayFadeTimeout.current) {
          clearTimeout(overlayFadeTimeout.current)
          overlayFadeTimeout.current = null
        }
        setLiveOverlay({ ...msg, fading: false })
      } else if (msg.type === 'fade') {
        // Il messaggio 'draw' più recente e questo 'fade' possono arrivare
        // molto ravvicinati (il presentatore li invia uno dopo l'altro senza
        // che qui in mezzo ci sia un vero movimento del puntatore a scandire
        // i fotogrammi, come invece accade naturalmente sulla finestra del
        // presentatore). Se React li applicasse nello stesso ciclo di
        // rendering, il browser non farebbe mai "vedere" l'opacità piena da
        // cui partire e la dissolvenza sparirebbe di colpo. Il doppio
        // requestAnimationFrame garantisce che il fotogramma con opacità
        // piena venga dipinto prima di far scattare la dissolvenza.
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            setLiveOverlay((current) => (current ? { ...current, fading: true } : current))
          })
        })
        overlayFadeTimeout.current = setTimeout(() => setLiveOverlay(null), OVERLAY_FADE_MS)
      } else {
        if (overlayFadeTimeout.current) {
          clearTimeout(overlayFadeTimeout.current)
          overlayFadeTimeout.current = null
        }
        setLiveOverlay(null)
      }
    })
  }, [])

  useEffect(() => {
    return laserChannel.subscribe((msg) => {
      if (msg.type === 'point') {
        setLaserPos({ x: msg.x, y: msg.y })
      } else if (msg.type === 'ping') {
        const { id, x, y } = msg
        setPings((current) => [...current, { id, x, y }])
        setTimeout(() => {
          setPings((current) => current.filter((ping) => ping.id !== id))
        }, RADAR_PING_TOTAL_MS)
      } else {
        setLaserPos(null)
      }
    })
  }, [])

  // Anteprima "in diretta" della pennellata di nebbia che il presentatore
  // sta ancora disegnando: fin quando non rilascia il puntatore non è
  // ancora salvata su Mappa.fog, quindi arriva solo da qui.
  useEffect(() => {
    return fogChannel.subscribe((msg) => {
      setLiveFogStroke(msg.type === 'stroke' ? msg.stroke : null)
    })
  }, [])

  useEffect(() => {
    if (cards.length === 0) return
    setActiveIndex((i) => (i < cards.length ? i : 0))
    const interval = setInterval(() => {
      setActiveIndex((current) => {
        if (cards.length <= 1) return 0
        let next = Math.floor(Math.random() * cards.length)
        if (next === current) {
          next = (next + 1) % cards.length
        }
        return next
      })
    }, 5000)
    return () => clearInterval(interval)
  }, [cards.length])

  // Riparte da uno zoom pulito ogni volta che il presentatore avvia una
  // nuova presentazione (nuova mappa, o si passa da una foto a una mappa).
  useEffect(() => {
    resetZoom()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presentazione])

  const mappaPresentata =
    presentazione?.tipo === 'mappa' ? (mappe.find((m) => m.id === presentazione.mappaId) ?? null) : null
  const mapImage = useMappaImage(mappaPresentata)
  const naturalSize = useImageNaturalSize(mapImage)
  const cell = mappaPresentata?.grid.dimensione || 64
  const gridOffsetX = mappaPresentata?.grid.offsetX ?? 0
  const gridOffsetY = mappaPresentata?.grid.offsetY ?? 0

  // Anche da qui è possibile trascinare i token: lo spostamento viene
  // salvato sulla mappa reale (si riflette quindi anche sullo schermo del
  // presentatore), esattamente come accade nel verso opposto.
  const handleMoveToken = (tokenId: string, col: number, row: number) => {
    if (!mappaPresentata) return
    updateMappa(mappaPresentata.id, {
      tokens: mappaPresentata.tokens.map((t) => (t.id === tokenId ? { ...t, col, row } : t)),
    })
  }

  const current = cards[activeIndex]

  return (
    <div ref={scrollRef} className="relative h-screen w-screen overflow-auto bg-black">
      {presentazione?.tipo === 'foto' && (
        <div className="flex h-screen w-screen items-center justify-center">
          <img
            src={presentazione.foto}
            alt={presentazione.nome}
            className="max-h-full max-w-full object-contain"
          />
        </div>
      )}

      {presentazione?.tipo === 'mappa' &&
        (!mappaPresentata || !naturalSize ? (
          <div className="flex h-screen w-screen items-center justify-center">
            <Loader2 className="h-10 w-10 animate-spin text-amber-500" />
          </div>
        ) : (
          <>
            <div style={{ width: naturalSize.width * zoom, height: naturalSize.height * zoom }}>
              <div
                className="relative origin-top-left"
                style={{
                  width: naturalSize.width,
                  height: naturalSize.height,
                  transform: `scale(${zoom})`,
                }}
              >
                <img
                  src={mapImage}
                  alt={mappaPresentata.nome}
                  draggable={false}
                  className="absolute inset-0 h-full w-full select-none"
                />
                {mappaPresentata.grid.attiva && (
                  <MapGridOverlay
                    cell={cell}
                    width={naturalSize.width}
                    height={naturalSize.height}
                    offsetX={gridOffsetX}
                    offsetY={gridOffsetY}
                  />
                )}
                {mappaPresentata.tokens
                  .filter((t) => t.tipo !== 'tunnel')
                  .map((t) => (
                    <MapTokenView
                      key={t.id}
                      token={t}
                      cell={cell}
                      offsetX={gridOffsetX}
                      offsetY={gridOffsetY}
                      zoom={zoom}
                      icona={resolveTokenIcona(t, { pgs, pngs, mostri, oggettiMappa, mappe }).foto}
                      iconaId={resolveTokenIcona(t, { pgs, pngs, mostri, oggettiMappa, mappe }).fotoId}
                      valoreLato={mappaPresentata.grid.valoreLato}
                      unitaMisura={mappaPresentata.grid.unitaMisura}
                      onMove={handleMoveToken}
                    />
                  ))}
                {/* La nebbia va sopra ai token: sullo spettatore deve
                    nasconderli del tutto quando sono sotto una zona oscurata. */}
                <FogOverlay
                  strokes={[...(mappaPresentata.fog ?? []), ...(liveFogStroke ? [liveFogStroke] : [])]}
                  width={naturalSize.width}
                  height={naturalSize.height}
                  mode="spettatore"
                  coperturaTotale={mappaPresentata.fogCoperta}
                />
                {liveOverlay && (
                  <ShapeOverlay
                    shape={liveOverlay.shape}
                    originX={liveOverlay.originX}
                    originY={liveOverlay.originY}
                    x={liveOverlay.x}
                    y={liveOverlay.y}
                    fading={liveOverlay.fading}
                    cell={cell}
                    valoreLato={mappaPresentata.grid.valoreLato}
                    unitaMisura={mappaPresentata.grid.unitaMisura}
                  />
                )}
                {laserPos && <LaserDot x={laserPos.x} y={laserPos.y} />}
                {pings.map((ping) => (
                  <RadarPing key={ping.id} x={ping.x} y={ping.y} />
                ))}
              </div>
            </div>
            {mappaPresentata.combattimento?.attivo && (
              <TurnOrderStrip
                ordine={mappaPresentata.combattimento.ordine}
                turnoIndex={mappaPresentata.combattimento.turnoIndex}
                tokens={mappaPresentata.tokens}
                resolveIcona={(t) => resolveTokenIcona(t, { pgs, pngs, mostri, oggettiMappa, mappe })}
                filterToken={(t) => !t.nascosto}
              />
            )}
          </>
        ))}

      {!presentazione && (
        <div className="flex h-screen w-screen flex-col items-center justify-center gap-8 bg-[#0d0b09] px-16 text-center">
          <Loader2 className="h-14 w-14 animate-spin text-amber-500" />
          {current ? (
            <p className="max-w-4xl whitespace-pre-wrap text-3xl font-medium leading-snug text-amber-100">
              {current.testo}
            </p>
          ) : (
            <p className="text-lg text-amber-100/30">In attesa...</p>
          )}
        </div>
      )}
    </div>
  )
}
