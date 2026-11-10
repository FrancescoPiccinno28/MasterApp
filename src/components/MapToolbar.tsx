import { useState } from 'react'
import {
  Circle,
  CloudFog,
  DoorOpen,
  Eraser,
  Eye,
  EyeOff,
  MapPin,
  MousePointerClick,
  Paintbrush,
  PanelRightClose,
  PanelRightOpen,
  Square,
  Swords,
  Triangle,
} from 'lucide-react'
import type { OverlayShape } from '../store/overlayChannel'

export type MapTool = 'nessuno' | 'fog' | 'overlay' | 'laser' | 'nota' | 'tunnel'
export type FogBrushMode = 'aggiungi' | 'rimuovi'

interface MapToolbarProps {
  isCombatOpen: boolean
  onToggleCombat: () => void
  activeTool: MapTool
  onToggleFog: () => void
  fogBrushScale: number
  onChangeFogBrushScale: (scale: number) => void
  fogMode: FogBrushMode
  onChangeFogMode: (mode: FogBrushMode) => void
  onCoverAllFog: () => void
  onClearAllFog: () => void
  overlayShape: OverlayShape
  onSelectOverlay: (shape: OverlayShape) => void
  onToggleOverlayOff: () => void
  onToggleLaser: () => void
  onToggleNota: () => void
  onToggleTunnel: () => void
  isRightPanelOpen: boolean
  onToggleRightPanel: () => void
}

/**
 * Colonna di strumenti fissa sul bordo sinistro della mappa: resta ferma a
 * schermo indipendentemente da zoom e scorrimento della mappa sottostante
 * (a differenza dei controlli che stavano semplicemente "sopra" l'area
 * scrollabile). Raccoglie l'apertura del gestore incontri e gli strumenti
 * di nebbia di guerra, overlay d'area e puntatore laser.
 */
export default function MapToolbar({
  isCombatOpen,
  onToggleCombat,
  activeTool,
  onToggleFog,
  fogBrushScale,
  onChangeFogBrushScale,
  fogMode,
  onChangeFogMode,
  onCoverAllFog,
  onClearAllFog,
  overlayShape,
  onSelectOverlay,
  onToggleOverlayOff,
  onToggleLaser,
  onToggleNota,
  onToggleTunnel,
  isRightPanelOpen,
  onToggleRightPanel,
}: MapToolbarProps) {
  const [showShapePicker, setShowShapePicker] = useState(false)

  const baseBtn =
    'flex h-10 w-10 items-center justify-center rounded-lg text-amber-100/70 hover:bg-amber-900/60 hover:text-amber-100'
  const activeBtn = 'bg-amber-600 text-[#1b1712] hover:bg-amber-500'

  const overlayShapeIcon =
    overlayShape === 'cerchio' ? (
      <Circle className="h-5 w-5" />
    ) : overlayShape === 'rettangolo' ? (
      <Square className="h-5 w-5" />
    ) : (
      <Triangle className="h-5 w-5" />
    )

  return (
    <>
      <div className="absolute left-3 top-3 z-20 flex flex-col gap-1.5 rounded-xl bg-[#1b1712]/85 p-1.5 shadow-lg">
        <button
          onClick={onToggleCombat}
          title="Combattimento"
          className={[baseBtn, isCombatOpen ? activeBtn : ''].join(' ')}
        >
          <Swords className="h-5 w-5" />
        </button>

        <div className="relative">
          <button
            onClick={onToggleFog}
            title="Nebbia di guerra"
            className={[baseBtn, activeTool === 'fog' ? activeBtn : ''].join(' ')}
          >
            <CloudFog className="h-5 w-5" />
          </button>
          {activeTool === 'fog' && (
            <div className="absolute left-full top-0 z-10 ml-1.5 w-52 rounded-lg bg-[#1b1712] p-3 shadow-lg ring-1 ring-amber-900/40">
              <div className="flex items-center justify-between gap-2">
                <button
                  onClick={() => onChangeFogMode('aggiungi')}
                  title="Pennello: copre di nebbia"
                  className={[
                    'flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs',
                    fogMode === 'aggiungi'
                      ? activeBtn
                      : 'text-amber-100/70 hover:bg-amber-900/60 hover:text-amber-100',
                  ].join(' ')}
                >
                  <Paintbrush className="h-3.5 w-3.5" />
                  Pennello
                </button>
                <button
                  onClick={() => onChangeFogMode('rimuovi')}
                  title="Gomma: rimuove la nebbia già dipinta"
                  className={[
                    'flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs',
                    fogMode === 'rimuovi'
                      ? activeBtn
                      : 'text-amber-100/70 hover:bg-amber-900/60 hover:text-amber-100',
                  ].join(' ')}
                >
                  <Eraser className="h-3.5 w-3.5" />
                  Gomma
                </button>
              </div>
              <p className="mt-1 text-[10px] text-amber-100/40">
                Tieni premuto Shift per invertire al volo.
              </p>

              <label className="mt-3 flex flex-col gap-1 text-xs text-amber-100/70">
                Dimensione pennello
                <input
                  type="range"
                  min={0.15}
                  max={3}
                  step={0.05}
                  value={fogBrushScale}
                  onChange={(e) => onChangeFogBrushScale(Number(e.target.value))}
                  className="accent-amber-600"
                />
              </label>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-amber-900/40 pt-3">
                <button
                  onClick={onCoverAllFog}
                  title="Copre l'intera mappa di nebbia"
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs text-amber-100/70 hover:bg-amber-900/60 hover:text-amber-100"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  Copri tutto
                </button>
                <button
                  onClick={onClearAllFog}
                  title="Rimuove tutta la nebbia dalla mappa"
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs text-amber-100/70 hover:bg-amber-900/60 hover:text-amber-100"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Scopri tutto
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            onClick={() => {
              if (activeTool === 'overlay') {
                onToggleOverlayOff()
                setShowShapePicker(false)
              } else {
                setShowShapePicker((v) => !v)
              }
            }}
            title="Overlay d'area (cono, rettangolo, cerchio)"
            className={[baseBtn, activeTool === 'overlay' ? activeBtn : ''].join(' ')}
          >
            {overlayShapeIcon}
          </button>
          {showShapePicker && (
            <div className="absolute left-full top-0 ml-1.5 flex gap-1 rounded-lg bg-[#1b1712] p-1.5 shadow-lg ring-1 ring-amber-900/40">
              <button
                onClick={() => {
                  onSelectOverlay('cono')
                  setShowShapePicker(false)
                }}
                title="Cono"
                className={baseBtn}
              >
                <Triangle className="h-4 w-4" />
              </button>
              <button
                onClick={() => {
                  onSelectOverlay('rettangolo')
                  setShowShapePicker(false)
                }}
                title="Rettangolo"
                className={baseBtn}
              >
                <Square className="h-4 w-4" />
              </button>
              <button
                onClick={() => {
                  onSelectOverlay('cerchio')
                  setShowShapePicker(false)
                }}
                title="Cerchio"
                className={baseBtn}
              >
                <Circle className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        <button
          onClick={onToggleLaser}
          title="Puntatore laser"
          className={[baseBtn, activeTool === 'laser' ? activeBtn : ''].join(' ')}
        >
          <MousePointerClick className="h-5 w-5" />
        </button>

        <button
          onClick={onToggleNota}
          title="Note sulla mappa: segnalini numerati visibili solo a te, mai sullo schermo spettatore"
          className={[baseBtn, activeTool === 'nota' ? activeBtn : ''].join(' ')}
        >
          <MapPin className="h-5 w-5" />
        </button>

        <button
          onClick={onToggleTunnel}
          title="Tunnel: un token che porta a un'altra mappa con un click"
          className={[baseBtn, activeTool === 'tunnel' ? activeBtn : ''].join(' ')}
        >
          <DoorOpen className="h-5 w-5" />
        </button>
      </div>

      <button
        onClick={onToggleRightPanel}
        title={isRightPanelOpen ? 'Nascondi pannello laterale' : 'Mostra pannello laterale'}
        className="absolute right-3 top-3 z-20 flex items-center justify-center rounded-md bg-[#1b1712]/85 p-2 text-amber-100/70 hover:bg-amber-900/60 hover:text-amber-100"
      >
        {isRightPanelOpen ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
      </button>
    </>
  )
}
