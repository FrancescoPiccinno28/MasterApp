import { useEffect, useRef, useState } from 'react'
import type { DragEvent, FormEvent, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronRight,
  Folder,
  FolderPlus,
  MonitorPlay,
  MonitorX,
  Clapperboard,
  Plus,
  RotateCcw,
  Search,
  StickyNote,
  Trash2,
} from 'lucide-react'
import Modal from '../components/Modal'
import Avatar from '../components/Avatar'
import CharacterCard from '../components/CharacterCard'
import Collapsible from '../components/Collapsible'
import MapGridOverlay from '../components/MapGridOverlay'
import MapTokenView from '../components/MapTokenView'
import TokenMenu from '../components/TokenMenu'
import CombatSidebar from '../components/CombatSidebar'
import TurnOrderStrip from '../components/TurnOrderStrip'
import NotaMarker from '../components/NotaMarker'
import TunnelModal from '../components/TunnelModal'
import MapToolbar from '../components/MapToolbar'
import type { FogBrushMode, MapTool } from '../components/MapToolbar'
import ShapeOverlay from '../components/ShapeOverlay'
import LaserDot from '../components/LaserDot'
import RadarPing, { RADAR_PING_TOTAL_MS } from '../components/RadarPing'
import FogOverlay from '../components/FogOverlay'
import { overlayChannel, OVERLAY_FADE_MS } from '../store/overlayChannel'
import type { OverlayShape } from '../store/overlayChannel'
import { laserChannel } from '../store/laserChannel'
import { fogChannel } from '../store/fogChannel'
import { PgQuickView, PngQuickView, MostroQuickView } from '../components/QuickViews'
import MostriPage from './Mostri'
import { useCollection } from '../store/useCollection'
import { STORAGE_KEYS } from '../store/keys'
import { useSession } from '../store/SessionContext'
import { fileToDataUrl } from '../utils/file'
import { useImageNaturalSize } from '../hooks/useImageSize'
import { useMappaImage } from '../hooks/useMappaImage'
import { saveImage, deleteImage } from '../store/imageStore'
import { usePinchZoom } from '../hooks/usePinchZoom'
import { spectatorChannel, useSpectatorPresentazione } from '../store/spectatorChannel'
import { resolveTokenIcona, resolveTunnelMappa } from '../utils/mapTokens'
import { taglieToDimensione } from '../constants/mapSizes'
import type {
  Appunto,
  Combattimento,
  CombattimentoPartecipante,
  CondizioneId,
  Fazione,
  FogStroke,
  GruppoIncontri,
  GruppoMappe,
  Incontro,
  Mappa,
  MapToken,
  Mostro,
  NotaMappa,
  OggettoMappa,
  Pg,
  Png,
  Quest,
  Scena,
  TagliaCreatura,
} from '../types'

const DEFAULT_CELL = 64
// Regolamento base D&D 5e: una casella della griglia vale 5 piedi (1,5 m).
const DEFAULT_GRID_VALORE_LATO = 5
const DEFAULT_GRID_UNITA: 'm' | 'ft' = 'ft'

const EMPTY_MAPPA_FORM = { nome: '', immagine: '' }
type MappaFormState = typeof EMPTY_MAPPA_FORM

const EMPTY_OGGETTO_FORM = { nome: '', icona: '' }
type OggettoFormState = typeof EMPTY_OGGETTO_FORM

const EMPTY_GRUPPO_FORM = { nome: '' }
type GruppoFormState = typeof EMPTY_GRUPPO_FORM

type PanelTab = 'pg' | 'png' | 'mostri' | 'oggetti'
type ManagerTab = 'mappe' | 'mostri'
type TokenTipoPalette = 'pg' | 'png' | 'mostro' | 'oggetto'

interface PalettePayload {
  source: 'palette'
  tipo: TokenTipoPalette
  refId?: string
  nome: string
  icona?: string
  taglia?: TagliaCreatura
}

interface QuickView {
  tipo: 'pg' | 'png' | 'mostro'
  id: string
}

export default function MapModePage() {
  const navigate = useNavigate()
  const { items: mappe, add: addMappa, update: updateMappa, remove: removeMappa } =
    useCollection<Mappa>(STORAGE_KEYS.mappe)
  const { items: gruppi, add: addGruppo, remove: removeGruppo } = useCollection<GruppoMappe>(
    STORAGE_KEYS.gruppiMappe,
  )
  const { items: pgs } = useCollection<Pg>(STORAGE_KEYS.pg)
  const { items: pngs } = useCollection<Png>(STORAGE_KEYS.png)
  const { items: mostri } = useCollection<Mostro>(STORAGE_KEYS.mostri)
  const { items: incontri } = useCollection<Incontro>(STORAGE_KEYS.incontri)
  const { items: gruppiIncontri } = useCollection<GruppoIncontri>(STORAGE_KEYS.gruppiIncontri)
  const { items: scene } = useCollection<Scena>(STORAGE_KEYS.scene)
  const { items: fazioni } = useCollection<Fazione>(STORAGE_KEYS.fazione)
  const { items: quest } = useCollection<Quest>(STORAGE_KEYS.quest)
  const {
    items: oggettiMappa,
    add: addOggettoMappa,
    remove: removeOggettoMappa,
  } = useCollection<OggettoMappa>(STORAGE_KEYS.oggettiMappa)
  const presentazione = useSpectatorPresentazione()

  // Appunto rapido (Cmd/Ctrl+J): la barra di sessione con il pulsante
  // "Scrivi" non è visibile in Map Mode (schermo interamente dedicato alla
  // mappa), quindi questa è la scorciatoia da tastiera equivalente, per non
  // dover uscire dalla mappa per annotare qualcosa al volo durante la
  // sessione.
  const { sessione } = useSession()
  const { items: appunti, add: addAppunto, update: updateAppunto } = useCollection<Appunto>(
    STORAGE_KEYS.appunti,
  )
  const [isQuickNoteOpen, setIsQuickNoteOpen] = useState(false)
  const [quickNoteText, setQuickNoteText] = useState('')

  // Bottone "Scene" in alto: ritrova e legge al volo una scena già scritta
  // nella sezione generale Scene, senza uscire da Map Mode. isSceneBrowserOpen
  // apre il modale; sceneLettaId, quando impostato, mostra il testo intero di
  // quella scena invece dell'elenco con la ricerca.
  const [isSceneBrowserOpen, setIsSceneBrowserOpen] = useState(false)
  const [sceneSearch, setSceneSearch] = useState('')
  const [sceneLettaId, setSceneLettaId] = useState<string | null>(null)

  const [managerTab, setManagerTab] = useState<ManagerTab>('mappe')
  const [currentGroupId, setCurrentGroupId] = useState<string | null>(null)
  const [selectedMapId, setSelectedMapId] = useState<string | null>(null)
  const [isNewMapOpen, setIsNewMapOpen] = useState(false)
  const [mapForm, setMapForm] = useState<MappaFormState>(EMPTY_MAPPA_FORM)
  const [isNewGroupOpen, setIsNewGroupOpen] = useState(false)
  const [groupForm, setGroupForm] = useState<GruppoFormState>(EMPTY_GRUPPO_FORM)
  const [isNewOggettoOpen, setIsNewOggettoOpen] = useState(false)
  const [oggettoForm, setOggettoForm] = useState<OggettoFormState>(EMPTY_OGGETTO_FORM)
  const [panelTab, setPanelTab] = useState<PanelTab>('pg')
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [isCombatSidebarOpen, setIsCombatSidebarOpen] = useState(false)
  const [activeTool, setActiveTool] = useState<MapTool>('nessuno')
  const [editingNotaId, setEditingNotaId] = useState<string | null>(null)
  const [notaForm, setNotaForm] = useState({ numero: '', titolo: '', testo: '' })
  const [tunnelEditId, setTunnelEditId] = useState<string | null>(null)
  const [overlayShape, setOverlayShape] = useState<OverlayShape>('cerchio')
  const [drawingOverlay, setDrawingOverlay] = useState<{
    shape: OverlayShape
    originX: number
    originY: number
    x: number
    y: number
    fading?: boolean
  } | null>(null)
  const [laserPos, setLaserPos] = useState<{ x: number; y: number } | null>(null)
  const [pings, setPings] = useState<{ id: string; x: number; y: number }[]>([])
  const [drawingFog, setDrawingFog] = useState<FogStroke | null>(null)
  // Scala del pennello della nebbia, in multipli della dimensione di una
  // casella della griglia (0.5 = raggio pari a mezza cella, il default di
  // prima): regolabile dal pannello dello strumento nebbia.
  const [fogBrushScale, setFogBrushScale] = useState(0.5)
  const [fogMode, setFogMode] = useState<FogBrushMode>('aggiungi')
  const overlayFadeTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [quickView, setQuickView] = useState<QuickView | null>(null)
  const [tokenMenu, setTokenMenu] = useState<{ tokenId: string; x: number; y: number } | null>(null)
  const mapInnerRef = useRef<HTMLDivElement>(null)
  const { zoom, ref: scrollRef, resetZoom } = usePinchZoom({ min: 0.25, max: 4 })
  // Elemento scrollabile sottostante lo zoom "a pizzico": usePinchZoom
  // espone solo una ref callback, quindi per leggere/scrivere scrollLeft e
  // scrollTop durante il pan (tenere premuto e trascinare per spostare la
  // mappa) teniamo anche un riferimento diretto allo stesso nodo DOM.
  const scrollElRef = useRef<HTMLDivElement | null>(null)
  const panStart = useRef<{ x: number; y: number; scrollLeft: number; scrollTop: number } | null>(null)
  const [isPanning, setIsPanning] = useState(false)

  const selectedMap = mappe.find((m) => m.id === selectedMapId) ?? null
  const mapImage = useMappaImage(selectedMap)
  const naturalSize = useImageNaturalSize(mapImage)
  const cell = selectedMap?.grid.dimensione || DEFAULT_CELL
  const gridOffsetX = selectedMap?.grid.offsetX ?? 0
  const gridOffsetY = selectedMap?.grid.offsetY ?? 0

  // Riparti da uno zoom pulito ogni volta che si entra in una mappa diversa.
  useEffect(() => {
    resetZoom()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedMapId])

  // Apre/chiude la tendina dell'appunto rapido, azzerando il testo di volta
  // in volta: usata sia dal click sull'icona sia dalla scorciatoia Cmd/Ctrl+J
  // qui sotto (che quindi funziona anche per richiudere la tendina già
  // aperta, senza salvare, come Esc).
  const toggleQuickNote = () => {
    setIsQuickNoteOpen((current) => !current)
    setQuickNoteText('')
  }

  const openSceneBrowser = () => {
    setSceneSearch('')
    setSceneLettaId(null)
    setIsSceneBrowserOpen(true)
  }

  const closeSceneBrowser = () => {
    setIsSceneBrowserOpen(false)
    setSceneLettaId(null)
  }

  const sceneFiltrate = scene
    .filter((s) => s.nome.toLowerCase().includes(sceneSearch.trim().toLowerCase()))
    .sort((a, b) => a.nome.localeCompare(b.nome))
  const sceneLetta = sceneLettaId ? (scene.find((s) => s.id === sceneLettaId) ?? null) : null

  // Cmd/Ctrl+J apre/chiude la tendina per l'appunto rapido, da qualunque
  // punto ci si trovi in Map Mode (mappa, gestione mostri, ecc.) — non solo
  // cliccando l'icona in alto a destra.
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault()
        toggleQuickNote()
      }
    }
    window.addEventListener('keydown', handleGlobalKeyDown)
    return () => window.removeEventListener('keydown', handleGlobalKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Salva l'appunto rapido nella stessa "sezione appunti" usata dalla barra
  // di sessione (Sidebar.tsx): un appunto per sessione, con titolo
  // "Sessione N", a cui ogni nuova annotazione viene accodata.
  const salvaAppuntoRapido = () => {
    const contenuto = quickNoteText.trim()
    if (contenuto) {
      const titolo = `Sessione ${sessione}`
      const esistente = appunti.find((a) => a.titolo === titolo)
      if (esistente) {
        const nuovoContenuto = esistente.contenuto ? `${esistente.contenuto}\n\n${contenuto}` : contenuto
        updateAppunto(esistente.id, { contenuto: nuovoContenuto })
      } else {
        addAppunto({ titolo, contenuto } as unknown as Omit<Appunto, 'id' | 'dataCreazione' | 'dataAggiornamento'>)
      }
    }
    setQuickNoteText('')
    setIsQuickNoteOpen(false)
  }

  const handleQuickNoteKeyDown = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      salvaAppuntoRapido()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      setQuickNoteText('')
      setIsQuickNoteOpen(false)
    }
  }

  const inTrasmissione =
    presentazione?.tipo === 'mappa' && !!selectedMap && presentazione.mappaId === selectedMap.id

  const fazioneName = (id?: string) => fazioni.find((f) => f.id === id)?.nome
  const questTitolo = (id?: string) => quest.find((q) => q.id === id)?.titolo

  const quickPg = quickView?.tipo === 'pg' ? (pgs.find((p) => p.id === quickView.id) ?? null) : null
  const quickPng = quickView?.tipo === 'png' ? (pngs.find((p) => p.id === quickView.id) ?? null) : null
  const quickMostro =
    quickView?.tipo === 'mostro' ? (mostri.find((m) => m.id === quickView.id) ?? null) : null

  const tokenMenuToken = selectedMap?.tokens.find((t) => t.id === tokenMenu?.tokenId) ?? null

  // --- gruppi (cartelle di mappe) ---

  const getBreadcrumbChain = (groupId: string | null): GruppoMappe[] => {
    const chain: GruppoMappe[] = []
    let current = groupId ? gruppi.find((g) => g.id === groupId) : undefined
    while (current) {
      chain.unshift(current)
      current = current.parentId ? gruppi.find((g) => g.id === current!.parentId) : undefined
    }
    return chain
  }

  const collectDescendantGroupIds = (groupId: string): string[] => {
    const children = gruppi.filter((g) => g.parentId === groupId)
    return children.reduce<string[]>((acc, c) => [...acc, c.id, ...collectDescendantGroupIds(c.id)], [])
  }

  const openNewGroup = () => {
    setGroupForm(EMPTY_GRUPPO_FORM)
    setIsNewGroupOpen(true)
  }

  const handleSubmitGroup = (e: FormEvent) => {
    e.preventDefault()
    if (!groupForm.nome.trim()) return
    addGruppo({ nome: groupForm.nome, parentId: currentGroupId ?? undefined })
    setIsNewGroupOpen(false)
  }

  const handleDeleteGroup = (groupId: string) => {
    const allIds = [groupId, ...collectDescendantGroupIds(groupId)]
    mappe.filter((m) => m.gruppoId && allIds.includes(m.gruppoId)).forEach((m) => handleDeleteMap(m.id))
    allIds.forEach((id) => removeGruppo(id))
    setCurrentGroupId((cur) => (cur && allIds.includes(cur) ? null : cur))
  }

  // --- mappe ---

  const openNewMap = () => {
    setMapForm(EMPTY_MAPPA_FORM)
    setIsNewMapOpen(true)
  }

  const handleMapImage = async (file: File | undefined) => {
    if (!file) return
    const dataUrl = await fileToDataUrl(file)
    setMapForm((s) => ({ ...s, immagine: dataUrl }))
  }

  const handleSubmitMap = async (e: FormEvent) => {
    e.preventDefault()
    if (!mapForm.immagine) return
    const immagineId = crypto.randomUUID()
    await saveImage(immagineId, mapForm.immagine)
    const created = addMappa({
      nome: mapForm.nome,
      immagineId,
      grid: {
        attiva: true,
        dimensione: DEFAULT_CELL,
        unitaMisura: DEFAULT_GRID_UNITA,
        valoreLato: DEFAULT_GRID_VALORE_LATO,
      },
      tokens: [],
      gruppoId: currentGroupId ?? undefined,
    })
    setIsNewMapOpen(false)
    setSelectedMapId(created.id)
  }

  const handleDeleteMap = (id: string) => {
    const map = mappe.find((m) => m.id === id)
    removeMappa(id)
    setSelectedMapId((cur) => (cur === id ? null : cur))
    if (presentazione?.tipo === 'mappa' && presentazione.mappaId === id) {
      spectatorChannel.clear()
    }
    if (map?.immagineId) {
      void deleteImage(map.immagineId)
    }
  }

  // --- oggetti mappa (catalogo generico) ---

  const openNewOggetto = () => {
    setOggettoForm(EMPTY_OGGETTO_FORM)
    setIsNewOggettoOpen(true)
  }

  const handleOggettoIcona = async (file: File | undefined) => {
    if (!file) return
    const dataUrl = await fileToDataUrl(file)
    setOggettoForm((s) => ({ ...s, icona: dataUrl }))
  }

  const handleSubmitOggetto = (e: FormEvent) => {
    e.preventDefault()
    if (!oggettoForm.nome.trim() || !oggettoForm.icona) return
    addOggettoMappa({ nome: oggettoForm.nome, icona: oggettoForm.icona })
    setIsNewOggettoOpen(false)
  }

  // --- trasmissione / token ---

  const handleTogglePresent = () => {
    if (!selectedMap) return
    if (inTrasmissione) {
      spectatorChannel.clear()
    } else {
      spectatorChannel.present({ tipo: 'mappa', mappaId: selectedMap.id })
    }
  }

  const handleMoveToken = (tokenId: string, col: number, row: number) => {
    if (!selectedMap) return
    updateMappa(selectedMap.id, {
      tokens: selectedMap.tokens.map((t) => (t.id === tokenId ? { ...t, col, row } : t)),
    })
  }

  // Sposta l'origine della griglia (in pixel, coordinate naturali
  // dell'immagine) senza toccare le celle dei token già posizionati: serve
  // ad allineare la griglia a una griglia già disegnata sulla foto di sfondo.
  const handleNudgeGrid = (dx: number, dy: number) => {
    if (!selectedMap) return
    updateMappa(selectedMap.id, {
      grid: {
        ...selectedMap.grid,
        offsetX: gridOffsetX + dx,
        offsetY: gridOffsetY + dy,
      },
    })
  }

  const handleResetGridOffset = () => {
    if (!selectedMap) return
    updateMappa(selectedMap.id, { grid: { ...selectedMap.grid, offsetX: 0, offsetY: 0 } })
  }

  const handleRemoveToken = (tokenId: string) => {
    if (!selectedMap) return
    updateMappa(selectedMap.id, { tokens: selectedMap.tokens.filter((t) => t.id !== tokenId) })
    setTokenMenu((cur) => (cur?.tokenId === tokenId ? null : cur))
  }

  const handleResizeToken = (tokenId: string, dimensione: number) => {
    if (!selectedMap) return
    updateMappa(selectedMap.id, {
      tokens: selectedMap.tokens.map((t) => (t.id === tokenId ? { ...t, dimensione } : t)),
    })
  }

  const handleToggleNascosto = (tokenId: string) => {
    if (!selectedMap) return
    updateMappa(selectedMap.id, {
      tokens: selectedMap.tokens.map((t) => (t.id === tokenId ? { ...t, nascosto: !t.nascosto } : t)),
    })
  }

  const handleToggleCondizione = (tokenId: string, condizioneId: CondizioneId) => {
    if (!selectedMap) return
    updateMappa(selectedMap.id, {
      tokens: selectedMap.tokens.map((t) => {
        if (t.id !== tokenId) return t
        const attuali = t.condizioni ?? []
        const attiva = attuali.some((c) => c.id === condizioneId)
        const condizioni = attiva
          ? attuali.filter((c) => c.id !== condizioneId)
          : [...attuali, { id: condizioneId }]
        return { ...t, condizioni }
      }),
    })
  }

  const handleSetEsaustoLivello = (tokenId: string, livello: number) => {
    if (!selectedMap) return
    updateMappa(selectedMap.id, {
      tokens: selectedMap.tokens.map((t) => {
        if (t.id !== tokenId) return t
        const condizioni = (t.condizioni ?? []).map((c) => (c.id === 'esausto' ? { ...c, livello } : c))
        return { ...t, condizioni }
      }),
    })
  }

  const onOpenSheet = (tipo: 'pg' | 'png' | 'mostro', id: string) => {
    setQuickView({ tipo, id })
  }

  // Prova a leggere un numero dal campo "hp" (testo libero) della scheda
  // collegata al token, da usare come hp massimi di partenza quando lo si
  // aggiunge al combattimento. Se non è un numero valido, resta senza hp
  // massimi impostati e li si può scrivere a mano nella barra laterale.
  const parseHpMassimi = (token: MapToken): number | undefined => {
    let raw: string | undefined
    if (token.tipo === 'pg') raw = pgs.find((p) => p.id === token.refId)?.hp
    else if (token.tipo === 'png') raw = pngs.find((p) => p.id === token.refId)?.combattimento?.hp
    else if (token.tipo === 'mostro') raw = mostri.find((m) => m.id === token.refId)?.hp
    if (!raw) return undefined
    const match = raw.match(/\d+/)
    return match ? Number(match[0]) : undefined
  }

  const handleAddPartecipante = (tokenId: string) => {
    if (!selectedMap) return
    const attuale: Combattimento = selectedMap.combattimento ?? {
      attivo: false,
      partecipanti: [],
      ordine: [],
      turnoIndex: 0,
    }
    if (attuale.partecipanti.some((p) => p.tokenId === tokenId)) {
      setIsCombatSidebarOpen(true)
      return
    }
    const token = selectedMap.tokens.find((t) => t.id === tokenId)
    const hpMassimi = token ? parseHpMassimi(token) : undefined
    const nuovoPartecipante: CombattimentoPartecipante = {
      tokenId,
      iniziativa: 0,
      hpMassimi,
      hpAttuali: hpMassimi,
    }
    updateMappa(selectedMap.id, {
      combattimento: {
        ...attuale,
        partecipanti: [...attuale.partecipanti, nuovoPartecipante],
        ordine: attuale.attivo ? [...attuale.ordine, tokenId] : attuale.ordine,
      },
    })
    setIsCombatSidebarOpen(true)
  }

  // Posiziona in un angolo libero della mappa i token di un incontro, in un
  // blocco compatto: parte subito sotto al token più in basso già presente
  // (per non sovrapporsi a quanto piazzato a mano) e scorre le celle da
  // sinistra a destra, andando a capo quando supera MAX_COL. I mostri dello
  // stesso tipo vengono numerati (es. "Goblin 1", "Goblin 2") solo se ce ne è
  // più di uno, per restare leggibili nella barra dei turni.
  const MAX_COL_INCONTRO = 10
  const placeIncontroTokens = (voci: { mostro: Mostro; quantita: number }[]): MapToken[] => {
    if (!selectedMap) return []
    let row = selectedMap.tokens.reduce((max, t) => Math.max(max, t.row + (t.dimensione ?? 1)), 0)
    let col = 0
    let rowMaxDim = 1
    const nuovi: MapToken[] = []
    for (const { mostro, quantita } of voci) {
      const dimensione = taglieToDimensione(mostro.taglia)
      for (let i = 0; i < quantita; i++) {
        if (col > 0 && col + dimensione > MAX_COL_INCONTRO) {
          col = 0
          row += rowMaxDim
          rowMaxDim = 1
        }
        nuovi.push({
          id: crypto.randomUUID(),
          tipo: 'mostro',
          refId: mostro.id,
          nome: quantita > 1 ? `${mostro.nome} ${i + 1}` : mostro.nome,
          col,
          row,
          dimensione,
        })
        col += dimensione
        rowMaxDim = Math.max(rowMaxDim, dimensione)
      }
    }
    return nuovi
  }

  // "Aggiungi incontro" nella barra del combattimento: crea di colpo tutti i
  // token dei mostri dell'incontro scelto, li piazza sulla mappa e li
  // aggiunge come partecipanti al combattimento (iniziativa a 0, da
  // compilare a mano) — resta solo da aggiungere i token dei pg e tutte le
  // iniziative prima di avviare il combattimento.
  const handleAddIncontro = (incontroId: string) => {
    if (!selectedMap) return
    const incontro = incontri.find((i) => i.id === incontroId)
    if (!incontro) return
    const voci = incontro.mostri
      .map((v) => ({ mostro: mostri.find((m) => m.id === v.mostroId), quantita: v.quantita }))
      .filter((v): v is { mostro: Mostro; quantita: number } => !!v.mostro && v.quantita > 0)
    if (voci.length === 0) return

    const nuoviToken = placeIncontroTokens(voci)
    if (nuoviToken.length === 0) return

    const attuale: Combattimento = selectedMap.combattimento ?? {
      attivo: false,
      partecipanti: [],
      ordine: [],
      turnoIndex: 0,
    }
    const nuoviPartecipanti: CombattimentoPartecipante[] = nuoviToken.map((t) => {
      const hpMassimi = parseHpMassimi(t)
      return { tokenId: t.id, iniziativa: 0, hpMassimi, hpAttuali: hpMassimi }
    })
    updateMappa(selectedMap.id, {
      tokens: [...selectedMap.tokens, ...nuoviToken],
      combattimento: {
        ...attuale,
        partecipanti: [...attuale.partecipanti, ...nuoviPartecipanti],
        ordine: attuale.attivo ? [...attuale.ordine, ...nuoviToken.map((t) => t.id)] : attuale.ordine,
      },
    })
    setIsCombatSidebarOpen(true)
  }

  const handleRemovePartecipante = (tokenId: string) => {
    if (!selectedMap?.combattimento) return
    const attuale = selectedMap.combattimento
    const partecipanti = attuale.partecipanti.filter((p) => p.tokenId !== tokenId)
    const posizioneRimossa = attuale.ordine.indexOf(tokenId)
    const ordine = attuale.ordine.filter((id) => id !== tokenId)
    let turnoIndex = attuale.turnoIndex
    if (posizioneRimossa !== -1 && posizioneRimossa < attuale.turnoIndex) {
      turnoIndex = Math.max(0, turnoIndex - 1)
    }
    turnoIndex = ordine.length > 0 ? turnoIndex % ordine.length : 0
    updateMappa(selectedMap.id, { combattimento: { ...attuale, partecipanti, ordine, turnoIndex } })
  }

  const handleSetIniziativa = (tokenId: string, value: number) => {
    if (!selectedMap?.combattimento) return
    const attuale = selectedMap.combattimento
    updateMappa(selectedMap.id, {
      combattimento: {
        ...attuale,
        partecipanti: attuale.partecipanti.map((p) => (p.tokenId === tokenId ? { ...p, iniziativa: value } : p)),
      },
    })
  }

  const handleSetHpAttuali = (tokenId: string, value: number) => {
    if (!selectedMap?.combattimento) return
    const attuale = selectedMap.combattimento
    updateMappa(selectedMap.id, {
      combattimento: {
        ...attuale,
        partecipanti: attuale.partecipanti.map((p) => (p.tokenId === tokenId ? { ...p, hpAttuali: value } : p)),
      },
    })
  }

  const handleAdjustHp = (tokenId: string, delta: number) => {
    if (!selectedMap?.combattimento) return
    const attuale = selectedMap.combattimento
    updateMappa(selectedMap.id, {
      combattimento: {
        ...attuale,
        partecipanti: attuale.partecipanti.map((p) =>
          p.tokenId === tokenId ? { ...p, hpAttuali: (p.hpAttuali ?? 0) + delta } : p,
        ),
      },
    })
  }

  const handleStartCombat = () => {
    if (!selectedMap?.combattimento) return
    const attuale = selectedMap.combattimento
    const ordine = [...attuale.partecipanti].sort((a, b) => b.iniziativa - a.iniziativa).map((p) => p.tokenId)
    updateMappa(selectedMap.id, { combattimento: { ...attuale, attivo: true, ordine, turnoIndex: 0 } })
  }

  const handleNextTurn = () => {
    if (!selectedMap?.combattimento || selectedMap.combattimento.ordine.length === 0) return
    const attuale = selectedMap.combattimento
    updateMappa(selectedMap.id, {
      combattimento: { ...attuale, turnoIndex: (attuale.turnoIndex + 1) % attuale.ordine.length },
    })
  }

  const handleEndCombat = () => {
    if (!selectedMap) return
    updateMappa(selectedMap.id, { combattimento: undefined })
    setIsCombatSidebarOpen(false)
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    if (!selectedMap || !mapInnerRef.current) return
    const raw = e.dataTransfer.getData('text/plain')
    if (!raw) return
    let payload: PalettePayload
    try {
      payload = JSON.parse(raw)
    } catch {
      return
    }
    if (payload.source !== 'palette') return

    // Il contenitore è visivamente scalato (zoom): riportiamo le coordinate
    // del rilascio alle unità "naturali" della mappa prima di calcolare la
    // cella di destinazione.
    const rect = mapInnerRef.current.getBoundingClientRect()
    const x = (e.clientX - rect.left) / zoom
    const y = (e.clientY - rect.top) / zoom
    const col = Math.max(0, Math.floor((x - gridOffsetX) / cell))
    const row = Math.max(0, Math.floor((y - gridOffsetY) / cell))

    const dimensione = payload.tipo === 'mostro' ? taglieToDimensione(payload.taglia) : 1
    const newToken: MapToken = {
      id: crypto.randomUUID(),
      tipo: payload.tipo,
      refId: payload.refId,
      nome: payload.nome,
      col,
      row,
      dimensione,
    }
    updateMappa(selectedMap.id, { tokens: [...selectedMap.tokens, newToken] })
  }

  // Converte la posizione del puntatore nelle unità "naturali" della mappa
  // (indipendenti dallo zoom), usate sia per dipingere la nebbia sia per
  // disegnare overlay e laser: stessa logica di handleDrop qui sopra.
  const getNaturalPoint = (e: { clientX: number; clientY: number }) => {
    if (!mapInnerRef.current) return null
    const rect = mapInnerRef.current.getBoundingClientRect()
    return { x: (e.clientX - rect.left) / zoom, y: (e.clientY - rect.top) / zoom }
  }

  // Rilasciato il puntatore (o cambiato strumento): l'overlay non cambia
  // più forma ma si dissolve gradualmente invece di sparire di colpo.
  const fadeOutOverlay = () => {
    if (overlayFadeTimeout.current) {
      clearTimeout(overlayFadeTimeout.current)
      overlayFadeTimeout.current = null
    }
    setDrawingOverlay((current) => {
      if (!current) return null
      overlayChannel.send({ type: 'fade' })
      overlayFadeTimeout.current = setTimeout(() => setDrawingOverlay(null), OVERLAY_FADE_MS)
      return { ...current, fading: true }
    })
  }

  // Cambio strumento a metà disegno: annulla subito, senza dissolvenza.
  const cancelOverlay = () => {
    if (overlayFadeTimeout.current) {
      clearTimeout(overlayFadeTimeout.current)
      overlayFadeTimeout.current = null
    }
    overlayChannel.send({ type: 'clear' })
    setDrawingOverlay(null)
  }

  const handleToggleTool = (tool: MapTool) => {
    setActiveTool((current) => {
      const next = current === tool ? 'nessuno' : tool
      if (current === 'laser' && next !== 'laser') {
        laserChannel.send({ type: 'hide' })
        setLaserPos(null)
      }
      if (current === 'overlay' && next !== 'overlay') {
        cancelOverlay()
      }
      return next
    })
  }

  const handleSelectOverlayShape = (shape: OverlayShape) => {
    if (activeTool === 'laser') {
      laserChannel.send({ type: 'hide' })
      setLaserPos(null)
    }
    setOverlayShape(shape)
    setActiveTool('overlay')
  }

  const handleMapPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activeTool === 'nessuno') {
      // Nessuno strumento attivo: tenendo premuto il tasto sinistro e
      // trascinando si sposta la mappa (pan), come su una mappa vera,
      // invece di dover usare le barre di scorrimento. Token, segnalini e
      // gli altri controlli sopra la mappa fermano la propagazione del
      // proprio pointerdown prima che arrivi qui, quindi questo scatta
      // solo cliccando sullo sfondo.
      if (e.button !== 0 || !scrollElRef.current) return
      panStart.current = {
        x: e.clientX,
        y: e.clientY,
        scrollLeft: scrollElRef.current.scrollLeft,
        scrollTop: scrollElRef.current.scrollTop,
      }
      setIsPanning(true)
      ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
      return
    }
    const p = getNaturalPoint(e)
    if (!p) return
    if (activeTool === 'fog') {
      // Pennellata di nebbia libera: non è vincolata alle caselle della
      // griglia, segue il puntatore come un vero pennello. La modalità
      // (pennello/gomma) si sceglie dal pannello dello strumento; tenere
      // premuto Shift la inverte al volo per quel tratto.
      const modo: FogStroke['modo'] =
        e.shiftKey ? (fogMode === 'aggiungi' ? 'rimuovi' : 'aggiungi') : fogMode
      const stroke: FogStroke = {
        points: [{ x: p.x, y: p.y }],
        radius: cell * fogBrushScale,
        modo,
      }
      setDrawingFog(stroke)
      fogChannel.send({ type: 'stroke', stroke })
    } else if (activeTool === 'overlay') {
      setDrawingOverlay({ shape: overlayShape, originX: p.x, originY: p.y, x: p.x, y: p.y })
    } else if (activeTool === 'laser') {
      // Click con il laser attivo: un'onda radar per far notare il punto,
      // su entrambe le schermate, senza lasciare traccia.
      const id = crypto.randomUUID()
      setPings((current) => [...current, { id, x: p.x, y: p.y }])
      laserChannel.send({ type: 'ping', x: p.x, y: p.y, id })
      setTimeout(() => {
        setPings((current) => current.filter((ping) => ping.id !== id))
      }, RADAR_PING_TOTAL_MS)
    } else if (activeTool === 'nota' && selectedMap) {
      // Click con lo strumento note attivo: crea subito un nuovo segnalino
      // numerato nel punto cliccato e apre la sua descrizione per scriverla
      // al volo. Resta attivo per aggiungerne altri senza dover ricliccare
      // il pulsante ogni volta.
      // L'incremento automatico considera solo le etichette puramente
      // numeriche già usate (es. "2b" viene ignorata): la numerazione resta
      // comunque liberamente modificabile dopo la creazione.
      const numeriEsistenti = (selectedMap.note ?? [])
        .map((n) => Number(n.numero))
        .filter((n) => Number.isInteger(n))
      const prossimoNumero = numeriEsistenti.length > 0 ? Math.max(...numeriEsistenti) + 1 : 1
      const nuovaNota: NotaMappa = {
        id: crypto.randomUUID(),
        numero: String(prossimoNumero),
        x: p.x,
        y: p.y,
        dimensione: 1,
        testo: '',
      }
      updateMappa(selectedMap.id, { note: [...(selectedMap.note ?? []), nuovaNota] })
      setEditingNotaId(nuovaNota.id)
      setNotaForm({ numero: nuovaNota.numero, titolo: '', testo: '' })
    } else if (activeTool === 'tunnel' && selectedMap) {
      // Click con lo strumento tunnel attivo: piazza subito il token nel
      // punto cliccato (stessa logica col/row del drop dalla palette) e
      // apre la scelta della mappa collegata. Icona e nome del token sono
      // risolti dinamicamente dalla mappa scelta (vedi utils/mapTokens.ts),
      // non copiati qui.
      const col = Math.max(0, Math.floor((p.x - gridOffsetX) / cell))
      const row = Math.max(0, Math.floor((p.y - gridOffsetY) / cell))
      const nuovoTunnel: MapToken = {
        id: crypto.randomUUID(),
        tipo: 'tunnel',
        nome: 'Tunnel',
        col,
        row,
        dimensione: 1,
      }
      updateMappa(selectedMap.id, { tokens: [...selectedMap.tokens, nuovoTunnel] })
      setTunnelEditId(nuovoTunnel.id)
    }
  }

  const handleMapPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activeTool === 'nessuno') {
      if (panStart.current && scrollElRef.current) {
        scrollElRef.current.scrollLeft = panStart.current.scrollLeft - (e.clientX - panStart.current.x)
        scrollElRef.current.scrollTop = panStart.current.scrollTop - (e.clientY - panStart.current.y)
      }
      return
    }
    const p = getNaturalPoint(e)
    if (!p) return
    if (activeTool === 'fog') {
      setDrawingFog((current) => {
        if (!current) return current
        const next = { ...current, points: [...current.points, { x: p.x, y: p.y }] }
        fogChannel.send({ type: 'stroke', stroke: next })
        return next
      })
    } else if (activeTool === 'overlay') {
      setDrawingOverlay((current) => {
        if (!current) return current
        const next = { ...current, x: p.x, y: p.y }
        overlayChannel.send({ type: 'draw', shape: next.shape, originX: next.originX, originY: next.originY, x: next.x, y: next.y })
        return next
      })
    } else if (activeTool === 'laser') {
      setLaserPos(p)
      laserChannel.send({ type: 'point', x: p.x, y: p.y })
    }
  }

  // Rilasciato il puntatore: se stavamo dipingendo nebbia, la pennellata
  // in corso viene salvata definitivamente su Mappa.fog (fin lì era solo
  // un'anteprima condivisa via fogChannel, mai scritta su storage).
  const commitFog = () => {
    if (drawingFog && selectedMap) {
      updateMappa(selectedMap.id, { fog: [...(selectedMap.fog ?? []), drawingFog] })
    }
    setDrawingFog(null)
    fogChannel.send({ type: 'end' })
  }

  // "Copri tutto"/"Scopri tutto": azzerano le pennellate esistenti e
  // impostano la mappa come interamente coperta o interamente scoperta in
  // un colpo solo, così le pennellate successive ripartono da una base
  // pulita invece di sommarsi a quelle già presenti.
  const handleCoverAllFog = () => {
    if (!selectedMap) return
    updateMappa(selectedMap.id, { fog: [], fogCoperta: true })
  }

  const handleClearAllFog = () => {
    if (!selectedMap) return
    updateMappa(selectedMap.id, { fog: [], fogCoperta: false })
  }

  const handleSaveNota = () => {
    if (!selectedMap || !editingNotaId) return
    updateMappa(selectedMap.id, {
      note: (selectedMap.note ?? []).map((n) =>
        n.id === editingNotaId
          ? {
              ...n,
              numero: notaForm.numero.trim() || n.numero,
              titolo: notaForm.titolo.trim() || undefined,
              testo: notaForm.testo,
            }
          : n,
      ),
    })
    setEditingNotaId(null)
  }

  const handleDeleteNota = (id: string) => {
    if (!selectedMap) return
    updateMappa(selectedMap.id, { note: (selectedMap.note ?? []).filter((n) => n.id !== id) })
    setEditingNotaId(null)
  }

  const openNota = (nota: NotaMappa) => {
    setEditingNotaId(nota.id)
    setNotaForm({ numero: nota.numero, titolo: nota.titolo ?? '', testo: nota.testo })
  }

  const handleResizeNota = (id: string, dimensione: number) => {
    if (!selectedMap) return
    updateMappa(selectedMap.id, {
      note: (selectedMap.note ?? []).map((n) => (n.id === id ? { ...n, dimensione } : n)),
    })
  }

  const handleSaveTunnel = (mappaCollegataId: string | undefined) => {
    if (!selectedMap || !tunnelEditId) return
    updateMappa(selectedMap.id, {
      tokens: selectedMap.tokens.map((t) => (t.id === tunnelEditId ? { ...t, mappaCollegataId } : t)),
    })
    setTunnelEditId(null)
  }

  const handleDeleteTunnel = (id: string) => {
    if (!selectedMap) return
    updateMappa(selectedMap.id, { tokens: selectedMap.tokens.filter((t) => t.id !== id) })
    setTunnelEditId(null)
  }

  const handleMapPointerUp = () => {
    panStart.current = null
    setIsPanning(false)
    commitFog()
    fadeOutOverlay()
  }

  const handleMapPointerLeave = () => {
    panStart.current = null
    setIsPanning(false)
    commitFog()
    fadeOutOverlay()
    if (activeTool === 'laser') {
      setLaserPos(null)
      laserChannel.send({ type: 'hide' })
    }
  }

  const subGroups = gruppi.filter((g) => (g.parentId ?? null) === currentGroupId)
  const mapsHere = mappe.filter((m) => (m.gruppoId ?? null) === currentGroupId)
  const breadcrumb = getBreadcrumbChain(currentGroupId)

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#14110f]">
      <div className="flex shrink-0 items-center justify-between border-b border-amber-900/30 bg-[#1b1712] px-4 py-2">
        <div className="flex items-center gap-3">
          <button
            onClick={() => (selectedMap ? setSelectedMapId(null) : navigate('/'))}
            className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-amber-100/70 hover:bg-amber-900/30 hover:text-amber-100"
          >
            <ArrowLeft className="h-4 w-4" />
            {selectedMap ? 'Tutte le mappe' : "Torna all'app"}
          </button>
          {selectedMap && <span className="text-sm font-medium text-amber-100">{selectedMap.nome}</span>}
        </div>

        <div className="flex items-center gap-2">
          {selectedMap && (
            <button
              onClick={handleTogglePresent}
              className={[
                'flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium',
                inTrasmissione
                  ? 'border border-amber-600 text-amber-300 hover:bg-amber-900/30'
                  : 'bg-amber-600 text-[#1b1712] hover:bg-amber-500',
              ].join(' ')}
            >
              {inTrasmissione ? (
                <>
                  <MonitorX className="h-4 w-4" />
                  Interrompi trasmissione
                </>
              ) : (
                <>
                  <MonitorPlay className="h-4 w-4" />
                  Trasmetti su schermo spettatore
                </>
              )}
            </button>
          )}

          <button
            onClick={openSceneBrowser}
            title="Scene"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-amber-100/70 hover:bg-amber-900/60 hover:text-amber-100"
          >
            <Clapperboard className="h-4 w-4" />
          </button>

          <div className="relative">
            <button
              onClick={toggleQuickNote}
              title="Appunto rapido (Cmd+J)"
              className={[
                'flex h-9 w-9 items-center justify-center rounded-lg text-amber-100/70 hover:bg-amber-900/60 hover:text-amber-100',
                isQuickNoteOpen ? 'bg-amber-600 text-[#1b1712] hover:bg-amber-500' : '',
              ].join(' ')}
            >
              <StickyNote className="h-4 w-4" />
            </button>
            {isQuickNoteOpen && (
              <div className="absolute right-0 top-full z-50 mt-1.5 w-80 rounded-xl bg-[#1b1712] p-3 shadow-xl ring-1 ring-amber-900/40">
                <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-amber-100/50">
                  <StickyNote className="h-3.5 w-3.5" />
                  Appunto rapido — Sessione {sessione}
                </div>
                <textarea
                  autoFocus
                  rows={4}
                  value={quickNoteText}
                  onChange={(e) => setQuickNoteText(e.target.value)}
                  onKeyDown={handleQuickNoteKeyDown}
                  placeholder="Scrivi e premi Invio per salvare..."
                  className="w-full resize-none rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
                />
                <p className="mt-1.5 text-[10px] text-amber-100/40">
                  Invio per salvare · Cmd+J o Esc per annullare · Shift+Invio per andare a capo
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {isSceneBrowserOpen && (
        <Modal title={sceneLetta ? sceneLetta.nome : 'Scene'} onClose={closeSceneBrowser}>
          {sceneLetta ? (
            <div>
              <button
                onClick={() => setSceneLettaId(null)}
                className="mb-3 flex items-center gap-1.5 text-sm text-amber-100/60 hover:text-amber-100"
              >
                <ArrowLeft className="h-4 w-4" />
                Torna all'elenco
              </button>
              <div className="max-h-[60vh] overflow-y-auto pr-1">
                <p className="whitespace-pre-wrap text-sm text-amber-100/80">{sceneLetta.descrizione}</p>
              </div>
            </div>
          ) : (
            <div>
              <div className="relative mb-3">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-100/40" />
                <input
                  autoFocus
                  type="text"
                  value={sceneSearch}
                  onChange={(e) => setSceneSearch(e.target.value)}
                  placeholder="Cerca per nome..."
                  className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-9 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
                />
              </div>
              {scene.length === 0 ? (
                <p className="text-sm text-amber-100/40">
                  Non hai ancora scritto nessuna scena. Creane una nella sezione Scene.
                </p>
              ) : sceneFiltrate.length === 0 ? (
                <p className="text-sm text-amber-100/40">Nessuna scena trovata con questo nome.</p>
              ) : (
                <div className="max-h-[50vh] space-y-1 overflow-y-auto">
                  {sceneFiltrate.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setSceneLettaId(s.id)}
                      className="flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm text-amber-100/80 hover:bg-amber-900/20"
                    >
                      <span className="truncate">{s.nome}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </Modal>
      )}

      <div className="min-h-0 flex-1">
        {!selectedMap ? (
          <div className="h-full overflow-y-auto p-8">
            <div className="mb-6 flex w-fit gap-1 rounded-lg border border-amber-900/30 bg-[#1b1712] p-1">
              <button
                onClick={() => setManagerTab('mappe')}
                className={[
                  'rounded-md px-4 py-1.5 text-sm transition-colors',
                  managerTab === 'mappe'
                    ? 'bg-amber-600 font-medium text-[#1b1712]'
                    : 'text-amber-100/60 hover:text-amber-100',
                ].join(' ')}
              >
                Mappe
              </button>
              <button
                onClick={() => setManagerTab('mostri')}
                className={[
                  'rounded-md px-4 py-1.5 text-sm transition-colors',
                  managerTab === 'mostri'
                    ? 'bg-amber-600 font-medium text-[#1b1712]'
                    : 'text-amber-100/60 hover:text-amber-100',
                ].join(' ')}
              >
                Mostri
              </button>
            </div>

            {managerTab === 'mappe' ? (
              <>
                <div className="mb-4 flex items-start justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-semibold text-amber-100">Mappe</h1>
                    <p className="mt-1 text-sm text-amber-100/50">
                      Il tuo virtual tabletop: organizza in gruppi, carica mappe e gestisci i token.
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      onClick={openNewGroup}
                      className="flex items-center gap-2 rounded-lg border border-amber-900/40 px-4 py-2 text-sm text-amber-100/80 hover:bg-amber-900/20"
                    >
                      <FolderPlus className="h-4 w-4" />
                      Nuovo gruppo
                    </button>
                    <button
                      onClick={openNewMap}
                      className="flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500"
                    >
                      <Plus className="h-4 w-4" />
                      Nuova mappa
                    </button>
                  </div>
                </div>

                <div className="mb-6 flex flex-wrap items-center gap-1 text-sm">
                  <button
                    onClick={() => setCurrentGroupId(null)}
                    className={
                      currentGroupId === null
                        ? 'font-medium text-amber-200'
                        : 'text-amber-100/50 hover:text-amber-200'
                    }
                  >
                    Root
                  </button>
                  {breadcrumb.map((g) => (
                    <span key={g.id} className="flex items-center gap-1">
                      <ChevronRight className="h-3.5 w-3.5 text-amber-100/30" />
                      <button
                        onClick={() => setCurrentGroupId(g.id)}
                        className={
                          g.id === currentGroupId
                            ? 'font-medium text-amber-200'
                            : 'text-amber-100/50 hover:text-amber-200'
                        }
                      >
                        {g.nome}
                      </button>
                    </span>
                  ))}
                </div>

                {subGroups.length === 0 && mapsHere.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-amber-900/40 bg-amber-900/5 px-6 py-14 text-center">
                    <p className="font-medium text-amber-100/70">Nessuna mappa qui</p>
                    <p className="mt-1 text-sm text-amber-100/40">
                      Crea un gruppo per organizzare le mappe oppure carica la prima immagine.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                    {subGroups.map((g) => (
                      <GroupCard
                        key={g.id}
                        gruppo={g}
                        onOpen={() => setCurrentGroupId(g.id)}
                        onDelete={() => handleDeleteGroup(g.id)}
                      />
                    ))}
                    {mapsHere.map((m) => (
                      <MapCard
                        key={m.id}
                        mappa={m}
                        onOpen={() => setSelectedMapId(m.id)}
                        onDelete={() => handleDeleteMap(m.id)}
                      />
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div>
                <div className="mb-6">
                  <h1 className="text-2xl font-semibold text-amber-100">Mostri</h1>
                  <p className="mt-1 text-sm text-amber-100/50">
                    Gestisci il bestiario: aggiungi, modifica o rimuovi i mostri della campagna.
                  </p>
                </div>
                <MostriPage />
              </div>
            )}
          </div>
        ) : (
          <div className="flex h-full">
            {isCombatSidebarOpen && (
              <CombatSidebar
                mappa={selectedMap}
                pgs={pgs}
                pngs={pngs}
                mostri={mostri}
                incontri={incontri}
                gruppiIncontri={gruppiIncontri}
                resolveIcona={(t) => resolveTokenIcona(t, { pgs, pngs, mostri, oggettiMappa, mappe })}
                onClose={() => setIsCombatSidebarOpen(false)}
                onAddPartecipante={handleAddPartecipante}
                onAddIncontro={handleAddIncontro}
                onRemovePartecipante={handleRemovePartecipante}
                onSetIniziativa={handleSetIniziativa}
                onAdjustHp={handleAdjustHp}
                onSetHpAttuali={handleSetHpAttuali}
                onStart={handleStartCombat}
                onNextTurn={handleNextTurn}
                onEndCombat={handleEndCombat}
              />
            )}
            <div className="relative flex-1 overflow-hidden">
              <div
                ref={(el) => {
                  scrollRef(el)
                  scrollElRef.current = el
                }}
                className="absolute inset-0 overflow-auto bg-black/40 p-4"
              >
                {naturalSize ? (
                  <div style={{ width: naturalSize.width * zoom, height: naturalSize.height * zoom }}>
                    <div
                      ref={mapInnerRef}
                      className={[
                        'relative origin-top-left',
                        activeTool !== 'nessuno'
                          ? 'cursor-crosshair'
                          : isPanning
                            ? 'cursor-grabbing'
                            : 'cursor-grab',
                      ].join(' ')}
                      style={{
                        width: naturalSize.width,
                        height: naturalSize.height,
                        transform: `scale(${zoom})`,
                      }}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={handleDrop}
                      onPointerDown={handleMapPointerDown}
                      onPointerMove={handleMapPointerMove}
                      onPointerUp={handleMapPointerUp}
                      onPointerLeave={handleMapPointerLeave}
                    >
                      <img
                        src={mapImage}
                        alt={selectedMap.nome}
                        draggable={false}
                        className="absolute inset-0 h-full w-full select-none"
                      />
                      {selectedMap.grid.attiva && (
                        <MapGridOverlay
                          cell={cell}
                          width={naturalSize.width}
                          height={naturalSize.height}
                          offsetX={gridOffsetX}
                          offsetY={gridOffsetY}
                        />
                      )}
                      <FogOverlay
                        strokes={[...(selectedMap.fog ?? []), ...(drawingFog ? [drawingFog] : [])]}
                        width={naturalSize.width}
                        height={naturalSize.height}
                        mode="presentatore"
                        coperturaTotale={selectedMap.fogCoperta}
                      />
                      {selectedMap.tokens.map((t) => {
                        const tunnelMappa = resolveTunnelMappa(t, mappe)
                        const displayToken = tunnelMappa ? { ...t, nome: tunnelMappa.nome } : t
                        return (
                          <MapTokenView
                            key={t.id}
                            token={displayToken}
                            cell={cell}
                            offsetX={gridOffsetX}
                            offsetY={gridOffsetY}
                            zoom={zoom}
                            icona={resolveTokenIcona(t, { pgs, pngs, mostri, oggettiMappa, mappe }).foto}
                            iconaId={resolveTokenIcona(t, { pgs, pngs, mostri, oggettiMappa, mappe }).fotoId}
                            valoreLato={selectedMap.grid.valoreLato}
                            unitaMisura={selectedMap.grid.unitaMisura}
                            interactive
                            onTokenMenu={(x, y) => {
                              // Un tunnel non apre il menu del token: un click
                              // passa direttamente alla mappa collegata, o
                              // apre la scelta della mappa se non è ancora
                              // stata impostata (invece di non fare nulla).
                              if (t.tipo === 'tunnel') {
                                if (t.mappaCollegataId) {
                                  setSelectedMapId(t.mappaCollegataId)
                                } else {
                                  setTunnelEditId(t.id)
                                }
                                return
                              }
                              setTokenMenu({ tokenId: t.id, x, y })
                            }}
                            onRemove={handleRemoveToken}
                            onResize={handleResizeToken}
                            onMove={handleMoveToken}
                            onEditLink={t.tipo === 'tunnel' ? () => setTunnelEditId(t.id) : undefined}
                          />
                        )
                      })}
                      {drawingOverlay && (
                        <ShapeOverlay
                          shape={drawingOverlay.shape}
                          originX={drawingOverlay.originX}
                          originY={drawingOverlay.originY}
                          x={drawingOverlay.x}
                          y={drawingOverlay.y}
                          fading={drawingOverlay.fading}
                          cell={cell}
                          valoreLato={selectedMap.grid.valoreLato}
                          unitaMisura={selectedMap.grid.unitaMisura}
                        />
                      )}
                      {laserPos && <LaserDot x={laserPos.x} y={laserPos.y} />}
                      {pings.map((ping) => (
                        <RadarPing key={ping.id} x={ping.x} y={ping.y} />
                      ))}
                      {(selectedMap.note ?? []).map((nota) => (
                        <NotaMarker
                          key={nota.id}
                          nota={nota}
                          cell={cell}
                          onOpen={() => openNota(nota)}
                          onResize={(dimensione) => handleResizeNota(nota.id, dimensione)}
                        />
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="p-4 text-sm text-amber-100/40">Caricamento mappa...</p>
                )}
              </div>

              {selectedMap.combattimento?.attivo && (
                <TurnOrderStrip
                  ordine={selectedMap.combattimento.ordine}
                  turnoIndex={selectedMap.combattimento.turnoIndex}
                  tokens={selectedMap.tokens}
                  resolveIcona={(t) => resolveTokenIcona(t, { pgs, pngs, mostri, oggettiMappa, mappe })}
                />
              )}

              <MapToolbar
                isCombatOpen={isCombatSidebarOpen}
                onToggleCombat={() => setIsCombatSidebarOpen((v) => !v)}
                activeTool={activeTool}
                onToggleFog={() => handleToggleTool('fog')}
                fogBrushScale={fogBrushScale}
                onChangeFogBrushScale={setFogBrushScale}
                fogMode={fogMode}
                onChangeFogMode={setFogMode}
                onCoverAllFog={handleCoverAllFog}
                onClearAllFog={handleClearAllFog}
                overlayShape={overlayShape}
                onSelectOverlay={handleSelectOverlayShape}
                onToggleOverlayOff={() => handleToggleTool('overlay')}
                onToggleLaser={() => handleToggleTool('laser')}
                onToggleNota={() => handleToggleTool('nota')}
                onToggleTunnel={() => handleToggleTool('tunnel')}
                isRightPanelOpen={isSidebarOpen}
                onToggleRightPanel={() => setIsSidebarOpen((v) => !v)}
              />
            </div>

            {isSidebarOpen && (
            <aside className="flex w-80 shrink-0 flex-col overflow-y-auto border-l border-amber-900/30 bg-[#1b1712]">
              <div className="border-b border-amber-900/30 p-4">
              <Collapsible title="Griglia">
                <label className="mb-2 flex items-center gap-2 text-sm text-amber-100/80">
                  <input
                    type="checkbox"
                    checked={selectedMap.grid.attiva}
                    onChange={(e) =>
                      updateMappa(selectedMap.id, {
                        grid: { ...selectedMap.grid, attiva: e.target.checked },
                      })
                    }
                    className="accent-amber-600"
                  />
                  Mostra griglia
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-amber-100/50">Dimensione cella</span>
                  <input
                    type="number"
                    min={8}
                    max={2000}
                    value={Math.round(selectedMap.grid.dimensione)}
                    onChange={(e) =>
                      updateMappa(selectedMap.id, {
                        grid: {
                          ...selectedMap.grid,
                          dimensione: Number(e.target.value) || DEFAULT_CELL,
                        },
                      })
                    }
                    className="w-20 rounded-lg border border-amber-900/40 bg-[#14110f] px-2 py-1 text-sm text-amber-100 outline-none focus:border-amber-600"
                  />
                  <span className="text-xs text-amber-100/40">px</span>
                </div>
                <p className="mt-2 text-xs text-amber-100/30">
                  I token si spostano a passi discreti di questa dimensione.
                </p>

                {naturalSize && (
                  <div className="mt-3 flex items-center gap-2 border-t border-amber-900/20 pt-3">
                    <label className="flex items-center gap-1.5 text-xs text-amber-100/50">
                      Colonne
                      <input
                        type="number"
                        min={1}
                        value={Math.round((naturalSize.width / cell) * 10) / 10}
                        onChange={(e) => {
                          const colonne = Number(e.target.value)
                          if (colonne > 0) {
                            updateMappa(selectedMap.id, {
                              grid: { ...selectedMap.grid, dimensione: naturalSize.width / colonne },
                            })
                          }
                        }}
                        className="w-16 rounded-lg border border-amber-900/40 bg-[#14110f] px-2 py-1 text-sm text-amber-100 outline-none focus:border-amber-600"
                      />
                    </label>
                    <label className="flex items-center gap-1.5 text-xs text-amber-100/50">
                      Righe
                      <input
                        type="number"
                        min={1}
                        value={Math.round((naturalSize.height / cell) * 10) / 10}
                        onChange={(e) => {
                          const righe = Number(e.target.value)
                          if (righe > 0) {
                            updateMappa(selectedMap.id, {
                              grid: { ...selectedMap.grid, dimensione: naturalSize.height / righe },
                            })
                          }
                        }}
                        className="w-16 rounded-lg border border-amber-900/40 bg-[#14110f] px-2 py-1 text-sm text-amber-100 outline-none focus:border-amber-600"
                      />
                    </label>
                  </div>
                )}
                <p className="mt-2 text-xs text-amber-100/30">
                  In alternativa, specifica in quante colonne o righe dividere la griglia: la dimensione
                  della cella (sopra) viene calcolata di conseguenza. Le celle restano quadrate, quindi se
                  le proporzioni dell'immagine non corrispondono esattamente l'altro valore potrebbe non
                  risultare un numero intero.
                </p>

                <div className="mt-3 flex items-center gap-2 border-t border-amber-900/20 pt-3">
                  <span className="text-xs text-amber-100/50">Lato casella</span>
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={selectedMap.grid.valoreLato ?? DEFAULT_GRID_VALORE_LATO}
                    onChange={(e) =>
                      updateMappa(selectedMap.id, {
                        grid: {
                          ...selectedMap.grid,
                          valoreLato: Number(e.target.value) || DEFAULT_GRID_VALORE_LATO,
                        },
                      })
                    }
                    className="w-16 rounded-lg border border-amber-900/40 bg-[#14110f] px-2 py-1 text-sm text-amber-100 outline-none focus:border-amber-600"
                  />
                  <select
                    value={selectedMap.grid.unitaMisura ?? DEFAULT_GRID_UNITA}
                    onChange={(e) =>
                      updateMappa(selectedMap.id, {
                        grid: {
                          ...selectedMap.grid,
                          unitaMisura: e.target.value as 'm' | 'ft',
                        },
                      })
                    }
                    className="rounded-lg border border-amber-900/40 bg-[#14110f] px-2 py-1 text-sm text-amber-100 outline-none focus:border-amber-600"
                  >
                    <option value="ft">piedi</option>
                    <option value="m">metri</option>
                  </select>
                </div>
                <p className="mt-2 text-xs text-amber-100/30">
                  Usato per mostrare la distanza mentre trascini un token.
                </p>

                <div className="mt-3 border-t border-amber-900/20 pt-3">
                  <span className="text-xs text-amber-100/50">Posizione griglia</span>
                  <p className="mt-1 text-xs text-amber-100/30">
                    Sposta l'origine della griglia per allinearla a una griglia già disegnata sull'immagine.
                  </p>
                  <div className="mt-2 flex items-start gap-3">
                    <div className="grid grid-cols-3 grid-rows-3 gap-1">
                      <div />
                      <button
                        type="button"
                        onClick={(e) => handleNudgeGrid(0, e.shiftKey ? -10 : -1)}
                        title="Su (Maiusc = 10px)"
                        className="flex h-7 w-7 items-center justify-center rounded-md bg-[#14110f] text-amber-100/70 ring-1 ring-amber-900/40 hover:bg-amber-900/60 hover:text-amber-100"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <div />
                      <button
                        type="button"
                        onClick={(e) => handleNudgeGrid(e.shiftKey ? -10 : -1, 0)}
                        title="Sinistra (Maiusc = 10px)"
                        className="flex h-7 w-7 items-center justify-center rounded-md bg-[#14110f] text-amber-100/70 ring-1 ring-amber-900/40 hover:bg-amber-900/60 hover:text-amber-100"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleResetGridOffset}
                        title="Reimposta a 0,0"
                        className="flex h-7 w-7 items-center justify-center rounded-md bg-[#14110f] text-amber-100/40 ring-1 ring-amber-900/40 hover:bg-amber-900/60 hover:text-amber-100"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleNudgeGrid(e.shiftKey ? 10 : 1, 0)}
                        title="Destra (Maiusc = 10px)"
                        className="flex h-7 w-7 items-center justify-center rounded-md bg-[#14110f] text-amber-100/70 ring-1 ring-amber-900/40 hover:bg-amber-900/60 hover:text-amber-100"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      <div />
                      <button
                        type="button"
                        onClick={(e) => handleNudgeGrid(0, e.shiftKey ? 10 : 1)}
                        title="Giù (Maiusc = 10px)"
                        className="flex h-7 w-7 items-center justify-center rounded-md bg-[#14110f] text-amber-100/70 ring-1 ring-amber-900/40 hover:bg-amber-900/60 hover:text-amber-100"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <div />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="flex items-center gap-1 text-xs text-amber-100/50">
                        X
                        <input
                          type="number"
                          value={gridOffsetX}
                          onChange={(e) =>
                            updateMappa(selectedMap.id, {
                              grid: { ...selectedMap.grid, offsetX: Number(e.target.value) || 0 },
                            })
                          }
                          className="w-16 rounded-lg border border-amber-900/40 bg-[#14110f] px-2 py-1 text-sm text-amber-100 outline-none focus:border-amber-600"
                        />
                        <span className="text-amber-100/40">px</span>
                      </label>
                      <label className="flex items-center gap-1 text-xs text-amber-100/50">
                        Y
                        <input
                          type="number"
                          value={gridOffsetY}
                          onChange={(e) =>
                            updateMappa(selectedMap.id, {
                              grid: { ...selectedMap.grid, offsetY: Number(e.target.value) || 0 },
                            })
                          }
                          className="w-16 rounded-lg border border-amber-900/40 bg-[#14110f] px-2 py-1 text-sm text-amber-100 outline-none focus:border-amber-600"
                        />
                        <span className="text-amber-100/40">px</span>
                      </label>
                    </div>
                  </div>
                </div>
              </Collapsible>
              </div>

              <div className="flex border-b border-amber-900/30">
                {(['pg', 'png', 'mostri', 'oggetti'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setPanelTab(t)}
                    className={[
                      'flex-1 px-2 py-2 text-xs transition-colors',
                      panelTab === t
                        ? 'border-b-2 border-amber-500 font-medium text-amber-300'
                        : 'text-amber-100/50 hover:text-amber-100',
                    ].join(' ')}
                  >
                    {t === 'pg' ? 'Pg' : t === 'png' ? 'Png' : t === 'mostri' ? 'Mostri' : 'Oggetti'}
                  </button>
                ))}
              </div>

              <div className="flex-1 p-3">
                {panelTab === 'pg' && (
                  <PaletteGrid
                    tipo="pg"
                    items={pgs.map((p) => ({ id: p.id, nome: p.nome, foto: p.foto }))}
                    emptyLabel="Non hai ancora creato nessun pg."
                  />
                )}
                {panelTab === 'png' && (
                  <PaletteGrid
                    tipo="png"
                    items={pngs.map((p) => ({ id: p.id, nome: p.nome, foto: p.foto }))}
                    emptyLabel="Non hai ancora creato nessun png."
                  />
                )}
                {panelTab === 'mostri' && (
                  <PaletteGrid
                    tipo="mostro"
                    items={mostri.map((m) => ({ id: m.id, nome: m.nome, foto: m.foto, taglia: m.taglia }))}
                    emptyLabel="Nessun mostro nel bestiario. Crealo dalla scheda Mostri (Tutte le mappe)."
                  />
                )}
                {panelTab === 'oggetti' && (
                  <div>
                    <button
                      onClick={openNewOggetto}
                      className="mb-3 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-amber-900/40 px-3 py-2 text-sm text-amber-100/70 hover:bg-amber-900/20"
                    >
                      <Plus className="h-4 w-4" />
                      Nuovo oggetto mappa
                    </button>
                    <PaletteGrid
                      tipo="oggetto"
                      items={oggettiMappa.map((o) => ({ id: o.id, nome: o.nome, foto: o.icona }))}
                      emptyLabel="Nessun oggetto generico ancora. Creane uno per iniziare (es. uno scrigno)."
                      onDeleteItem={removeOggettoMappa}
                    />
                  </div>
                )}
              </div>
            </aside>
            )}
          </div>
        )}
      </div>

      {isNewMapOpen && (
        <Modal title="Nuova mappa" onClose={() => setIsNewMapOpen(false)}>
          <form onSubmit={handleSubmitMap} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Nome
              </label>
              <input
                required
                type="text"
                value={mapForm.nome}
                onChange={(e) => setMapForm((s) => ({ ...s, nome: e.target.value }))}
                className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Immagine della mappa
              </label>
              {mapForm.immagine && (
                <img
                  src={mapForm.immagine}
                  alt=""
                  className="mb-2 max-h-40 w-full rounded-lg border border-amber-900/40 object-contain"
                />
              )}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleMapImage(e.target.files?.[0])}
                className="block w-full text-sm text-amber-100/70 file:mr-3 file:rounded-lg file:border file:border-amber-900/40 file:bg-transparent file:px-3 file:py-1.5 file:text-xs file:text-amber-100/70 hover:file:bg-amber-900/20"
              />
            </div>
            <div className="flex justify-end gap-2 border-t border-amber-900/30 pt-4">
              <button
                type="button"
                onClick={() => setIsNewMapOpen(false)}
                className="rounded-lg px-4 py-2 text-sm text-amber-100/60 hover:bg-amber-900/20"
              >
                Annulla
              </button>
              <button
                type="submit"
                disabled={!mapForm.immagine}
                className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500 disabled:opacity-40"
              >
                Salva
              </button>
            </div>
          </form>
        </Modal>
      )}

      {isNewGroupOpen && (
        <Modal title="Nuovo gruppo" onClose={() => setIsNewGroupOpen(false)}>
          <form onSubmit={handleSubmitGroup} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Nome del gruppo
              </label>
              <input
                required
                type="text"
                value={groupForm.nome}
                onChange={(e) => setGroupForm({ nome: e.target.value })}
                placeholder="Es. Atto 1, Sotterranei, Città..."
                className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
              />
            </div>
            <div className="flex justify-end gap-2 border-t border-amber-900/30 pt-4">
              <button
                type="button"
                onClick={() => setIsNewGroupOpen(false)}
                className="rounded-lg px-4 py-2 text-sm text-amber-100/60 hover:bg-amber-900/20"
              >
                Annulla
              </button>
              <button
                type="submit"
                className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500"
              >
                Crea
              </button>
            </div>
          </form>
        </Modal>
      )}

      {isNewOggettoOpen && (
        <Modal title="Nuovo oggetto mappa" onClose={() => setIsNewOggettoOpen(false)}>
          <form onSubmit={handleSubmitOggetto} className="space-y-4">
            <p className="text-xs text-amber-100/40">
              Oggetti generici da poter trascinare sulla mappa (es. uno scrigno, una trappola...).
              Non compaiono nella sezione Oggetti e Armi.
            </p>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/50">
                Nome
              </label>
              <input
                required
                type="text"
                value={oggettoForm.nome}
                onChange={(e) => setOggettoForm((s) => ({ ...s, nome: e.target.value }))}
                className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-600"
              />
            </div>
            <div className="flex items-center gap-4">
              <Avatar src={oggettoForm.icona} size={64} />
              <label className="cursor-pointer rounded-lg border border-amber-900/40 px-3 py-1.5 text-xs text-amber-100/70 hover:bg-amber-900/20">
                Carica icona
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleOggettoIcona(e.target.files?.[0])}
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 border-t border-amber-900/30 pt-4">
              <button
                type="button"
                onClick={() => setIsNewOggettoOpen(false)}
                className="rounded-lg px-4 py-2 text-sm text-amber-100/60 hover:bg-amber-900/20"
              >
                Annulla
              </button>
              <button
                type="submit"
                disabled={!oggettoForm.icona}
                className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-[#1b1712] hover:bg-amber-500 disabled:opacity-40"
              >
                Salva
              </button>
            </div>
          </form>
        </Modal>
      )}

      {quickPg && (
        <Modal title={quickPg.nome} onClose={() => setQuickView(null)}>
          <PgQuickView item={quickPg} fazioneName={fazioneName} />
        </Modal>
      )}
      {quickPng && (
        <Modal title={quickPng.nome} onClose={() => setQuickView(null)}>
          <PngQuickView item={quickPng} fazioneName={fazioneName} questTitolo={questTitolo} />
        </Modal>
      )}
      {quickMostro && (
        <Modal title={quickMostro.nome} onClose={() => setQuickView(null)}>
          <MostroQuickView item={quickMostro} />
        </Modal>
      )}

      {tokenMenu && tokenMenuToken && (
        <TokenMenu
          x={tokenMenu.x}
          y={tokenMenu.y}
          nome={tokenMenuToken.nome}
          icona={resolveTokenIcona(tokenMenuToken, { pgs, pngs, mostri, oggettiMappa, mappe }).foto}
          iconaId={resolveTokenIcona(tokenMenuToken, { pgs, pngs, mostri, oggettiMappa, mappe }).fotoId}
          canOpenSheet={
            (tokenMenuToken.tipo === 'pg' ||
              tokenMenuToken.tipo === 'png' ||
              tokenMenuToken.tipo === 'mostro') &&
            !!tokenMenuToken.refId
          }
          onOpenSheet={() => {
            if (
              (tokenMenuToken.tipo === 'pg' ||
                tokenMenuToken.tipo === 'png' ||
                tokenMenuToken.tipo === 'mostro') &&
              tokenMenuToken.refId
            ) {
              onOpenSheet(tokenMenuToken.tipo, tokenMenuToken.refId)
            }
            setTokenMenu(null)
          }}
          nascosto={!!tokenMenuToken.nascosto}
          onToggleNascosto={() => handleToggleNascosto(tokenMenuToken.id)}
          condizioni={tokenMenuToken.condizioni ?? []}
          onToggleCondizione={(id) => handleToggleCondizione(tokenMenuToken.id, id)}
          onSetEsaustoLivello={(livello) => handleSetEsaustoLivello(tokenMenuToken.id, livello)}
          inCombattimento={!!selectedMap?.combattimento?.partecipanti.some((p) => p.tokenId === tokenMenuToken.id)}
          onAddToCombattimento={() => {
            handleAddPartecipante(tokenMenuToken.id)
            setTokenMenu(null)
          }}
          onClose={() => setTokenMenu(null)}
        />
      )}

      {editingNotaId && selectedMap && (() => {
        const nota = selectedMap.note?.find((n) => n.id === editingNotaId)
        if (!nota) return null
        return (
          <Modal title={`Nota ${nota.numero}`} onClose={() => setEditingNotaId(null)}>
            <div className="space-y-3">
              <p className="text-xs text-amber-100/40">
                Visibile solo a te: non viene mai mostrata sullo schermo spettatore.
              </p>
              <div className="flex gap-3">
                <label className="flex w-24 flex-col gap-1 text-xs text-amber-100/70">
                  Numero
                  <input
                    type="text"
                    value={notaForm.numero}
                    onChange={(e) => setNotaForm((s) => ({ ...s, numero: e.target.value }))}
                    placeholder="es. 2b"
                    className="rounded-lg border border-amber-900/40 bg-[#14110f] p-2 text-sm text-amber-100 placeholder:text-amber-100/30 focus:border-amber-600 focus:outline-none"
                  />
                </label>
                <label className="flex flex-1 flex-col gap-1 text-xs text-amber-100/70">
                  Titolo (visibile solo aprendo la nota)
                  <input
                    type="text"
                    value={notaForm.titolo}
                    onChange={(e) => setNotaForm((s) => ({ ...s, titolo: e.target.value }))}
                    placeholder="es. Sala del trono"
                    className="rounded-lg border border-amber-900/40 bg-[#14110f] p-2 text-sm text-amber-100 placeholder:text-amber-100/30 focus:border-amber-600 focus:outline-none"
                  />
                </label>
              </div>
              <textarea
                autoFocus
                value={notaForm.testo}
                onChange={(e) => setNotaForm((s) => ({ ...s, testo: e.target.value }))}
                rows={8}
                placeholder="Descrizione della stanza o del punto..."
                className="w-full rounded-lg border border-amber-900/40 bg-[#14110f] p-3 text-sm text-amber-100 placeholder:text-amber-100/30 focus:border-amber-600 focus:outline-none"
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleDeleteNota(nota.id)}
                  className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-red-300/80 hover:bg-red-900/30 hover:text-red-200"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Elimina nota
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingNotaId(null)}
                    className="rounded-lg border border-amber-900/40 px-3 py-1.5 text-xs text-amber-100/70 hover:bg-amber-900/20"
                  >
                    Annulla
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveNota}
                    className="rounded-lg bg-amber-600 px-4 py-1.5 text-xs font-medium text-[#1b1712] hover:bg-amber-500"
                  >
                    Salva
                  </button>
                </div>
              </div>
            </div>
          </Modal>
        )
      })()}

      {tunnelEditId && selectedMap && (() => {
        const token = selectedMap.tokens.find((t) => t.id === tunnelEditId)
        if (!token) return null
        return (
          <TunnelModal
            mappe={mappe}
            mappaAttualeId={selectedMap.id}
            collegataId={token.mappaCollegataId}
            onSave={handleSaveTunnel}
            onDelete={() => handleDeleteTunnel(token.id)}
            onClose={() => setTunnelEditId(null)}
          />
        )
      })()}
    </div>
  )
}

function GroupCard({
  gruppo,
  onOpen,
  onDelete,
}: {
  gruppo: GruppoMappe
  onOpen: () => void
  onDelete: () => void
}) {
  return (
    <div
      onClick={onOpen}
      className="group relative flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-amber-900/30 bg-[#1b1712] p-3 hover:border-amber-700/50"
    >
      <button
        onClick={(e) => {
          e.stopPropagation()
          onDelete()
        }}
        className="absolute right-3 top-3 hidden rounded-md p-1.5 text-amber-100/50 hover:bg-red-900/40 hover:text-red-300 group-hover:block"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
      <Folder className="h-12 w-12 text-amber-600/70" />
      <span className="w-full truncate text-center text-sm font-medium text-amber-100">{gruppo.nome}</span>
    </div>
  )
}

function MapCard({
  mappa,
  onOpen,
  onDelete,
}: {
  mappa: Mappa
  onOpen: () => void
  onDelete: () => void
}) {
  const foto = useMappaImage(mappa)
  return <CharacterCard nome={mappa.nome} foto={foto} onClick={onOpen} onDelete={onDelete} />
}

function PaletteGrid({
  items,
  tipo,
  emptyLabel,
  onDeleteItem,
}: {
  items: { id: string; nome: string; foto?: string; taglia?: TagliaCreatura }[]
  tipo: TokenTipoPalette
  emptyLabel: string
  onDeleteItem?: (id: string) => void
}) {
  if (items.length === 0) {
    return <p className="text-sm text-amber-100/40">{emptyLabel}</p>
  }

  return (
    <div className="grid grid-cols-3 gap-2">
      {items.map((it) => (
        <div
          key={it.id}
          draggable
          onDragStart={(e) => {
            e.dataTransfer.setData(
              'text/plain',
              JSON.stringify({
                source: 'palette',
                tipo,
                refId: it.id,
                nome: it.nome,
                icona: it.foto,
                taglia: it.taglia,
              }),
            )
          }}
          title={`Trascina sulla mappa: ${it.nome}`}
          className="group relative flex cursor-grab flex-col items-center gap-1 rounded-lg border border-amber-900/30 bg-[#14110f] p-2 active:cursor-grabbing"
        >
          <Avatar src={it.foto} size={44} />
          <span className="w-full truncate text-center text-[11px] text-amber-100/70">{it.nome}</span>
          {onDeleteItem && (
            <button
              onClick={(e) => {
                e.stopPropagation()
                onDeleteItem(it.id)
              }}
              className="absolute right-1 top-1 hidden rounded-full bg-[#1b1712]/80 p-0.5 text-amber-100/60 hover:text-red-300 group-hover:block"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          )}
        </div>
      ))}
    </div>
  )
}
