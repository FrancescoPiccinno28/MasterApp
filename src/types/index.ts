export type StatoQuest = 'attiva' | 'completata' | 'fallita' | 'in_pausa'
export type Atteggiamento = 'alleato' | 'neutrale' | 'ostile' | 'sconosciuto'
export type TipoOggetto = 'arma' | 'oggetto' | 'armatura' | 'consumabile'
export type PesoArma = 'leggera' | 'pesante'
export type TipoDanno = 'tagliente' | 'contundente' | 'perforante' | 'elementale'
export type TipoArmatura = 'leggera' | 'media' | 'pesante'

export interface BaseEntity {
  id: string
  dataCreazione: string
  dataAggiornamento: string
}

export interface Quest extends BaseEntity {
  titolo: string
  assegnataDa?: string
  obiettivi: string
  descrizione: string
  stato: StatoQuest
  ricompensa?: string
}

export interface DiarioEntry extends BaseEntity {
  titolo: string
  data: string
  contenuto: string
}

export interface Statistiche {
  forza: string
  destrezza: string
  costituzione: string
  intelligenza: string
  saggezza: string
  carisma: string
}

export interface Pg extends BaseEntity {
  nome: string
  classe?: string
  razza?: string
  livello?: string
  background?: string
  foto?: string
  /** Riferimento a un'immagine salvata in IndexedDB (vedi store/imageStore.ts),
   * usato per le foto caricate di recente invece di incorporarle qui: la
   * foto inline sopra resta solo per retrocompatibilità con le schede
   * salvate prima della migrazione. */
  fotoId?: string
  fazioneId?: string
  hp?: string
  ca?: string
  iniziativa?: string
  velocita?: string
  statistiche: Statistiche
  inventario: string[]
  note?: string
  /** Storia del personaggio: può essere lunga, si scrive in una scheda
   * dedicata (vedi BackstoryModal) invece che in un campo del modulo
   * principale. */
  backstory?: string
  /** Id di altri Pg/Png collegati a questo (scelti dalla scheda backstory).
   * Gli id possono riferirsi sia a un Pg che a un Png: vanno risolti
   * cercando in entrambe le collezioni. */
  collegamenti?: string[]
}

export interface DatiCombattimento {
  hp?: string
  ca?: string
  iniziativa?: string
  attacchi?: string
  incantesimi?: string
  equipaggiamento?: string
  debolezzeImmunita?: string
  tratti?: string
  statistiche?: Statistiche
}

export interface Png extends BaseEntity {
  nome: string
  ruolo?: string
  luogo?: string
  atteggiamento: Atteggiamento
  descrizione: string
  foto?: string
  /** Vedi Pg.fotoId. */
  fotoId?: string
  fazioneId?: string
  questId?: string
  combattimento?: DatiCombattimento
  /** Vedi Pg.backstory. */
  backstory?: string
  /** Vedi Pg.collegamenti. */
  collegamenti?: string[]
}

export interface Fazione extends BaseEntity {
  nome: string
  allineamento?: string
  descrizione: string
}

export interface Luogo extends BaseEntity {
  nome: string
  tipo?: string
  descrizione: string
  foto?: string
  sottozone: string[]
  pngIds: string[]
  pngNarrativi?: string
  questIds: string[]
  oggettiTrovabili?: string
}

export interface OggettoArma extends BaseEntity {
  nome: string
  tipo: TipoOggetto
  rarita?: string
  descrizione: string
  danno?: string
  pesoArma?: PesoArma
  tipoDanno?: TipoDanno
  elemento?: string
  bonusCa?: string
  tipoArmatura?: TipoArmatura
  pgIds: string[]
  foto?: string
}

export interface Incantesimo extends BaseEntity {
  nome: string
  livello?: string
  scuola?: string
  descrizione: string
}

export interface Appunto extends BaseEntity {
  titolo: string
  contenuto: string
}

export interface Idea extends BaseEntity {
  titolo: string
  contenuto: string
  luoghiIds: string[]
  pgIds: string[]
  pngIds: string[]
}

export interface LoadingCard extends BaseEntity {
  testo: string
}

export interface ImmagineCard extends BaseEntity {
  nome: string
  foto: string
  /** Vedi Pg.fotoId. */
  fotoId?: string
}

export type MapTokenTipo = 'pg' | 'png' | 'mostro' | 'oggetto' | 'tunnel'

// Condizioni standard di D&D 5e applicabili a un token sulla mappa.
export type CondizioneId =
  | 'accecato'
  | 'affascinato'
  | 'assordato'
  | 'esausto'
  | 'spaventato'
  | 'afferrato'
  | 'incapacitato'
  | 'invisibile'
  | 'paralizzato'
  | 'pietrificato'
  | 'avvelenato'
  | 'prono'
  | 'trattenuto'
  | 'stordito'
  | 'privoDiSensi'

export interface TokenCondizione {
  id: CondizioneId
  // Solo per 'esausto': livello di esaustione (1-6).
  livello?: number
}

export interface MapToken {
  id: string
  tipo: MapTokenTipo
  refId?: string
  nome: string
  col: number
  row: number
  // Numero di celle occupate per lato (1 = taglia Media, 2 = Grande, ecc.).
  dimensione?: number
  // Se true, il token non viene mostrato sullo schermo spettatore (resta
  // visibile e modificabile solo dal presentatore).
  nascosto?: boolean
  // Condizioni di D&D attualmente attive sul token (avvelenato, prono, ecc.).
  condizioni?: TokenCondizione[]
  // Solo per tipo 'tunnel': id della mappa a cui questo token porta. Il
  // token prende come icona la miniatura di quella mappa e come nome il
  // suo nome (risolti dinamicamente, non copiati qui, così restano
  // aggiornati anche se la mappa collegata viene rinominata). Un click sul
  // token (fuori da strumenti di disegno) passa direttamente a quella
  // mappa invece di aprire il menu del token.
  mappaCollegataId?: string
}

export type UnitaMisuraMappa = 'm' | 'ft'

export interface MapGrid {
  attiva: boolean
  dimensione: number
  // Offset (in pixel, nelle coordinate naturali dell'immagine) dell'angolo
  // in alto a sinistra della cella (0,0): permette di allineare la griglia
  // sovrapposta a una griglia già disegnata sull'immagine di sfondo.
  offsetX?: number
  offsetY?: number
  // Quanto vale, nel mondo di gioco, il lato di una casella della griglia
  // (es. 1.5 metri, o 5 piedi come da regolamento base di D&D 5e).
  unitaMisura?: UnitaMisuraMappa
  valoreLato?: number
}

export interface CombattimentoPartecipante {
  tokenId: string
  // Valore di iniziativa dichiarato dal giocatore/DM (tiro di dado + eventuali
  // bonus): determina l'ordine dei turni quando il combattimento viene avviato.
  iniziativa: number
  hpAttuali?: number
  hpMassimi?: number
}

export interface Combattimento {
  // false finché si stanno ancora aggiungendo partecipanti e iniziativa
  // (fase di preparazione), true una volta avviato il combattimento.
  attivo: boolean
  partecipanti: CombattimentoPartecipante[]
  // Ordine dei turni (id dei token), calcolato una sola volta all'avvio in
  // base all'iniziativa (dal più alto al più basso) e tenuto fisso mentre il
  // combattimento è attivo, così modificare l'iniziativa a metà scontro non
  // sconvolge di chi è il turno.
  ordine: string[]
  turnoIndex: number
}

// Una singola pennellata di nebbia di guerra: una sequenza di punti (in
// coordinate "naturali" della mappa) tracciata trascinando il puntatore,
// disegnata con un tratto arrotondato di raggio `radius` — non è vincolata
// alle caselle della griglia, è un tratto libero come un vero pennello.
// `modo: 'rimuovi'` scherma (rende di nuovo visibile) l'area invece di
// coprirla, per poter "cancellare" nebbia già dipinta.
export interface FogStroke {
  points: { x: number; y: number }[]
  radius: number
  modo: 'aggiungi' | 'rimuovi'
}

// Segnalino numerato con una descrizione testuale, posizionato liberamente
// (non vincolato alla griglia) su un punto della mappa: pensato per
// annotare al volo la descrizione di una stanza mentre si gioca e
// richiamarla con un click, senza doverla ricordare o riscrivere. Visibile
// solo al DM: SpectatorView non legge mai `Mappa.note`, quindi questi
// segnalini non arrivano mai sullo schermo spettatore.
export interface NotaMappa {
  id: string
  // Etichetta mostrata sul segnalino: di norma un numero progressivo
  // assegnato automaticamente, ma liberamente modificabile (es. "2b", "2c"
  // per annotare varianti/sotto-punti dello stesso numero).
  numero: string
  // Titolo opzionale, visibile solo aprendo la nota (sul segnalino si vede
  // sempre e solo `numero`).
  titolo?: string
  // Posizione in coordinate "naturali" della mappa (come FogStroke.points),
  // non vincolata alle caselle della griglia.
  x: number
  y: number
  // Numero di celle occupate per lato, come MapToken.dimensione (1 = taglia
  // Media, di default, ridimensionabile con gli stessi passi dei token).
  dimensione?: number
  testo: string
}

export interface Mappa extends BaseEntity {
  nome: string
  /** @deprecated dati raw di mappe salvate prima della migrazione a
   * IndexedDB (vedi store/imageStore.ts); tenuto solo per compatibilità
   * con dati già esistenti. Le mappe nuove usano `immagineId`. */
  immagine?: string
  /** Riferimento all'immagine di sfondo salvata in IndexedDB. */
  immagineId?: string
  grid: MapGrid
  tokens: MapToken[]
  gruppoId?: string
  combattimento?: Combattimento
  // Nebbia di guerra dipinta a mano libera. Sullo schermo spettatore
  // nasconde del tutto la zona coperta; sul presentatore resta
  // semitrasparente (il DM vede sempre attraverso).
  fog?: FogStroke[]
  // true = la mappa parte interamente coperta (si "scopre" dipingendo con
  // il pennello in modalità rimuovi); di norma invece si parte scoperti e
  // si copre dipingendo. Impostato dai pulsanti "Copri tutto"/"Scopri
  // tutto": entrambi azzerano anche `fog`, così le pennellate successive
  // ripartono da una base pulita (tutta coperta o tutta scoperta).
  fogCoperta?: boolean
  // Segnalini numerati ad uso esclusivo del DM (vedi NotaMappa).
  note?: NotaMappa[]
}

export interface GruppoMappe extends BaseEntity {
  nome: string
  parentId?: string
}

export interface OggettoMappa extends BaseEntity {
  nome: string
  icona: string
}

export type TagliaCreatura = 'Minuscola' | 'Piccola' | 'Media' | 'Grande' | 'Enorme' | 'Mastodontica'

export interface Mostro extends BaseEntity {
  nome: string
  foto?: string
  /** Vedi Pg.fotoId. */
  fotoId?: string
  taglia?: TagliaCreatura
  tipo?: string
  allineamento?: string
  ca?: string
  hp?: string
  velocita?: string
  statistiche: Statistiche
  tiriSalvezza?: string
  abilita?: string
  vulnerabilita?: string
  resistenze?: string
  immunitaDanno?: string
  immunitaCondizione?: string
  sensi?: string
  linguaggi?: string
  sfida?: string
  tratti?: string
  azioni?: string
  // Es. "Parata": reazioni che il mostro può usare in risposta a un evento
  // (un attacco, un incantesimo...), distinte dalle azioni normali.
  reazioni?: string
  azioniLeggendarie?: string
  descrizione?: string
}

// Un tipo di mostro e quante copie prevede l'incontro (es. "4x Goblin").
export interface IncontroMostro {
  mostroId: string
  quantita: number
}

// Un incontro pre-preparato (sezione generale "Incontri"): un elenco di
// mostri con relativa quantità, pensato per essere richiamato da Map Mode
// con un click e far apparire di colpo tutti i loro token sulla mappa e
// come partecipanti al combattimento, pronti per l'iniziativa.
export interface Incontro extends BaseEntity {
  nome: string
  mostri: IncontroMostro[]
  // Cartella (vedi GruppoIncontri) in cui è organizzato questo incontro;
  // nessuna = alla radice.
  gruppoId?: string
}

// Cartella per organizzare gli incontri che sono vicini a livello tematico o
// narrativo (es. "Accampamento goblin", "Atto 2"): stesso meccanismo delle
// cartelle di mappe (GruppoMappe), nidificabili tramite parentId.
export interface GruppoIncontri extends BaseEntity {
  nome: string
  parentId?: string
}

// Una scena pre-scritta (sezione generale "Scene"): un nome e una
// descrizione anche molto lunga, da ritrovare e leggere al volo da Map Mode
// mentre si gestisce la mappa, senza doverla ridigitare o tenerla altrove.
export interface Scena extends BaseEntity {
  nome: string
  descrizione: string
}

export interface Evento extends BaseEntity {
  titolo: string
  descrizione?: string
  giorno: string
  ora?: string
}
