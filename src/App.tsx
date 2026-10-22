import { HashRouter, Routes, Route, useLocation } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import SessionBar from './components/SessionBar'
import PresenterButton from './components/PresenterButton'
import { GameClockProvider } from './store/GameClockContext'
import { SessionProvider } from './store/SessionContext'
import Panoramica from './pages/Panoramica'
import QuestPage from './pages/Quest'
import DiarioPage from './pages/Diario'
import CalendarioPage from './pages/Calendario'
import Personaggi from './pages/Personaggi'
import FazionePage from './pages/Fazione'
import LuoghiPage from './pages/Luoghi'
import OggettiArmiPage from './pages/OggettiArmi'
import IncantesimiPage from './pages/Incantesimi'
import AppuntiPage from './pages/Appunti'
import IncontriPage from './pages/Incontri'
import ScenePage from './pages/Scene'
import IdeaPage from './pages/Idea'
import LoadingCardsPage from './pages/LoadingCards'
import ImmaginiPage from './pages/Immagini'
import MapModePage from './pages/MapMode'
import SpectatorView from './pages/SpectatorView'

function App() {
  return (
    <GameClockProvider>
      <SessionProvider>
        <HashRouter>
          <AppShell />
        </HashRouter>
      </SessionProvider>
    </GameClockProvider>
  )
}

/**
 * La rotta /spectator è pensata per una finestra separata (secondo monitor):
 * non deve mai mostrare la sidebar, la barra di sessione o il pulsante del
 * presentatore, quindi viene resa fuori dal layout normale dell'app.
 */
function AppShell() {
  const location = useLocation()

  if (location.pathname === '/spectator') {
    return (
      <Routes>
        <Route path="/spectator" element={<SpectatorView />} />
      </Routes>
    )
  }

  // Map Mode è un virtual tabletop a schermo intero: niente sidebar/barra
  // sessione, per avere il massimo spazio per mappa ed editor dei token.
  if (location.pathname === '/map-mode') {
    return (
      <>
        <Routes>
          <Route path="/map-mode" element={<MapModePage />} />
        </Routes>
        <PresenterButton />
      </>
    )
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#14110f]">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <SessionBar />
        <main className="flex-1 overflow-y-auto">
          <Routes>
            <Route path="/" element={<Panoramica />} />
            <Route path="/quest" element={<QuestPage />} />
            <Route path="/diario" element={<DiarioPage />} />
            <Route path="/calendario" element={<CalendarioPage />} />
            <Route path="/personaggi" element={<Personaggi />} />
            <Route path="/fazione" element={<FazionePage />} />
            <Route path="/luoghi" element={<LuoghiPage />} />
            <Route path="/oggetti-armi" element={<OggettiArmiPage />} />
            <Route path="/incantesimi" element={<IncantesimiPage />} />
            <Route path="/appunti" element={<AppuntiPage />} />
            <Route path="/incontri" element={<IncontriPage />} />
            <Route path="/scene" element={<ScenePage />} />
            <Route path="/idea" element={<IdeaPage />} />
            <Route path="/loading-cards" element={<LoadingCardsPage />} />
            <Route path="/immagini" element={<ImmaginiPage />} />
            <Route path="/map-mode" element={<MapModePage />} />
          </Routes>
        </main>
      </div>
      <PresenterButton />
    </div>
  )
}

export default App
