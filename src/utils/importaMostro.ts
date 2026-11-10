// Utility per importare una scheda mostro da una pagina web (es. dungeonedraghi.it).
// Funziona in sola lettura: scarica il contenuto della pagina con richieste GET anonime
// (nessuna scrittura sul sito di origine, nessuno script eseguito, nessuna credenziale
// inviata) e ne estrae il testo con espressioni regolari. Per leggere la pagina usa un
// servizio pubblico di "lettura" (Jina Reader, r.jina.ai: riceve un URL e restituisce il
// contenuto testuale della pagina, pensato apposta per questo scopo), con un paio di
// alternative di sola lettura come riserva se non fosse raggiungibile.

import { STAT_FIELDS } from '../constants/stats'
import type { Statistiche } from '../types'

export interface DatiMostroImportati {
  nome?: string
  foto?: string
  taglia?: string
  tipo?: string
  allineamento?: string
  ca?: string
  hp?: string
  velocita?: string
  sfida?: string
  statistiche?: Partial<Statistiche>
  tiriSalvezza?: string
  abilita?: string
  vulnerabilita?: string
  resistenze?: string
  immunitaDanno?: string
  immunitaCondizione?: string
  sensi?: string
  linguaggi?: string
  tratti?: string
  azioni?: string
  reazioni?: string
  azioniLeggendarie?: string
  /** Avvisi non bloccanti su cosa non è stato possibile estrarre con certezza. */
  avvisi: string[]
}

/** Scarica la versione "lettore" della pagina: testo già pulito in formato Markdown. */
async function scaricaTestoLettore(url: string): Promise<string | undefined> {
  try {
    const res = await fetch(`https://r.jina.ai/${url}`, { method: 'GET', credentials: 'omit' })
    if (!res.ok) return undefined
    const testo = await res.text()
    return testo && testo.length > 100 ? testo : undefined
  } catch {
    return undefined
  }
}

/**
 * Scarica l'HTML grezzo della pagina (serve per trovare l'immagine, ed è anche una
 * riserva per il testo se la versione "lettore" non fosse disponibile). Prova prima lo
 * stesso servizio di lettura (in modalità HTML), poi un fetch diretto (funziona solo se
 * il sito lo permette), poi un proxy pubblico di sola lettura come ultima risorsa.
 */
async function scaricaHtmlPagina(url: string): Promise<string | undefined> {
  const tentativi: Array<() => Promise<Response>> = [
    () =>
      fetch(`https://r.jina.ai/${url}`, {
        method: 'GET',
        credentials: 'omit',
        headers: { 'x-respond-with': 'html' },
      }),
    () => fetch(url, { method: 'GET', credentials: 'omit' }),
    () => fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`, { method: 'GET', credentials: 'omit' }),
  ]
  for (const tenta of tentativi) {
    try {
      const res = await tenta()
      if (!res.ok) continue
      const testo = await res.text()
      if (testo && testo.length > 200) return testo
    } catch {
      // prova la prossima alternativa
    }
  }
  return undefined
}

/** Scarica un'immagine e la convertre in data URL (sola lettura, nessuna scrittura). */
async function scaricaFotoComeDataUrl(fotoUrl: string): Promise<string | undefined> {
  try {
    const res = await fetch(fotoUrl, { method: 'GET', credentials: 'omit' })
    if (!res.ok) return undefined
    const blob = await res.blob()
    if (blob.size === 0) return undefined
    return await blobInDataUrl(blob)
  } catch {
    return undefined
  }
}

function blobInDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

const ENTITA_HTML: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  '#39': "'",
  apos: "'",
  nbsp: ' ',
  agrave: 'à',
  egrave: 'è',
  eacute: 'é',
  igrave: 'ì',
  ograve: 'ò',
  ugrave: 'ù',
  Agrave: 'À',
  Egrave: 'È',
  Eacute: 'É',
  Igrave: 'Ì',
  Ograve: 'Ò',
  Ugrave: 'Ù',
}

function decodificaEntita(testo: string): string {
  return testo.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (match, codice: string) => {
    if (codice[0] === '#') {
      const puntoCodice =
        codice[1] === 'x' || codice[1] === 'X' ? parseInt(codice.slice(2), 16) : parseInt(codice.slice(1), 10)
      return Number.isFinite(puntoCodice) ? String.fromCodePoint(puntoCodice) : match
    }
    return ENTITA_HTML[codice] ?? match
  })
}

/** Converte l'HTML della pagina in testo semplice, una "riga" per blocco. */
function htmlInTesto(html: string): string {
  let testo = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
  testo = testo.replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr)[^>]*>/gi, '\n')
  testo = testo.replace(/<[^>]+>/g, ' ')
  testo = decodificaEntita(testo)
  return testo.replace(/[ \t]+/g, ' ')
}

/**
 * Normalizza le righe di testo prima dell'estrazione dei campi: elimina i marcatori di
 * intestazione Markdown ("### Sfida" -> "Sfida", usati dalla versione "lettore" della
 * pagina) e appiattisce le righe di tabella Markdown ("| Forza | 15 | +2 |" ->
 * "Forza 15 +2"), così le caratteristiche si leggono allo stesso modo sia che vengano
 * da una tabella HTML sia da una tabella Markdown.
 */
function normalizzaRighe(testo: string): string[] {
  const righe: string[] = []
  for (let riga of testo.split('\n')) {
    riga = riga.trim()
    if (!riga) continue
    riga = riga.replace(/^#{1,6}\s*/, '')
    if (riga.includes('|')) {
      const celle = riga
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((c) => c.trim())
      const solaRigaSeparatrice = celle.every((c) => c === '' || /^:?-{1,}:?$/.test(c))
      if (solaRigaSeparatrice) continue
      riga = celle.filter(Boolean).join(' ')
    }
    riga = riga.trim()
    if (riga) righe.push(riga)
  }
  return righe
}

function estraiImmagineDaHtml(html: string, paginaUrl: string): string | undefined {
  const matchOg =
    html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)
  let src = matchOg?.[1]
  if (!src) {
    const matchImg = html.match(/<img[^>]+src=["']([^"']+)["']/i)
    src = matchImg?.[1]
  }
  if (!src) return undefined
  try {
    return new URL(src, paginaUrl).href
  } catch {
    return undefined
  }
}

function estraiImmagineDaMarkdown(testo: string, paginaUrl: string): string | undefined {
  const match = testo.match(/!\[[^\]]*\]\(([^)\s]+)\)/)
  if (!match) return undefined
  try {
    return new URL(match[1], paginaUrl).href
  } catch {
    return undefined
  }
}

function estraiTitoloDaHtml(html: string): string | undefined {
  const match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)
  if (!match) return undefined
  const testo = htmlInTesto(match[1]).replace(/\n+/g, ' ').trim()
  return testo || undefined
}

function estraiTitoloDaMarkdown(testo: string): string | undefined {
  const match = testo.match(/^Title:\s*(.+)$/m)
  if (!match) return undefined
  let titolo = match[1].trim()
  const idx = titolo.indexOf(' - ')
  if (idx > 0) titolo = titolo.slice(0, idx).trim()
  return titolo || undefined
}

// Intestazioni note di una scheda mostro: servono da "confine" quando si estrae il
// contenuto di una sezione (es. "Azioni"), per non continuare a leggere oltre
// l'inizio della sezione successiva, indipendentemente da come sono ordinate
// nella pagina di origine.
const INTESTAZIONI_NOTE = [
  'tratti',
  'azioni',
  'reazioni',
  'azioni leggendarie',
  'descrizione',
  'competenze',
  'abilità',
  'abilita',
  'vulnerabilità',
  'vulnerabilita',
  'resistenze',
  'immunità ai danni',
  'immunita ai danni',
  'immunità alle condizioni',
  'immunita alle condizioni',
  'sensi',
  'linguaggi',
  'grado di sfida',
  'sfida',
  'taglia',
  'tipo',
  'allineamento',
  'classe armatura',
  'punti ferita',
  'velocità',
  'velocita',
  'tiri salvezza',
]

function trovaRigaEtichetta(righe: string[], nomi: string[]): number {
  const normNomi = nomi.map((n) => n.toLowerCase())
  for (let i = 0; i < righe.length; i++) {
    const riga = righe[i].toLowerCase().replace(/[:：]\s*$/, '')
    if (normNomi.some((n) => riga === n || riga.startsWith(`${n} `) || riga.startsWith(`${n}:`))) {
      return i
    }
  }
  return -1
}

function estraiCampo(righe: string[], nomi: string[]): string | undefined {
  const idx = trovaRigaEtichetta(righe, nomi)
  if (idx === -1) return undefined
  const riga = righe[idx]
  const normNomi = nomi.map((n) => n.toLowerCase())
  const etichettaTrovata = normNomi.find((n) => riga.toLowerCase().startsWith(n)) ?? ''
  const resto = riga.slice(etichettaTrovata.length).replace(/^[\s:：-]+/, '').trim()
  if (resto) return resto
  const prossima = righe[idx + 1]
  if (prossima && trovaRigaEtichetta([prossima], INTESTAZIONI_NOTE) === -1) return prossima.trim()
  return undefined
}

function estraiSezione(righe: string[], nomi: string[]): string | undefined {
  const idx = trovaRigaEtichetta(righe, nomi)
  if (idx === -1) return undefined
  const contenuto: string[] = []
  const LIMITE_RIGHE = 80
  for (let i = idx + 1; i < righe.length && i < idx + 1 + LIMITE_RIGHE; i++) {
    const normalizzata = righe[i].toLowerCase().replace(/[:：]\s*$/, '')
    const isAltraIntestazione = INTESTAZIONI_NOTE.some(
      (int) => !nomi.includes(int) && (normalizzata === int || normalizzata.startsWith(`${int} `)),
    )
    if (isAltraIntestazione) break
    contenuto.push(righe[i])
  }
  const testo = contenuto.join('\n').trim()
  return testo || undefined
}

function normalizzaTaglia(valore: string | undefined): string | undefined {
  if (!valore) return undefined
  const v = valore.toLowerCase()
  if (v.includes('minuscol')) return 'Minuscola'
  if (v.includes('piccol')) return 'Piccola'
  if (v.includes('medi')) return 'Media'
  if (v.includes('grand')) return 'Grande'
  if (v.includes('enorme') || v.includes('gigantesc')) return 'Enorme'
  if (v.includes('mastodontic') || v.includes('colossal')) return 'Mastodontica'
  return undefined
}

const INFO_CARATTERISTICHE: Array<{ chiave: keyof Statistiche; nomi: string[] }> = STAT_FIELDS.map((s) => ({
  chiave: s.key,
  nomi: [s.label.toLowerCase(), s.short.toLowerCase()],
}))

function estraiCaratteristiche(righe: string[]): Partial<Statistiche> {
  const risultato: Partial<Statistiche> = {}
  for (const { chiave, nomi } of INFO_CARATTERISTICHE) {
    const idx = trovaRigaEtichetta(righe, nomi)
    if (idx === -1) continue
    for (let i = idx; i < Math.min(idx + 3, righe.length); i++) {
      const match = righe[i].match(/(\d{1,2})\s*\([+-]?\d+\)/) || righe[i].match(/\b(\d{1,2})\b/)
      if (match) {
        risultato[chiave] = match[1]
        break
      }
    }
  }
  return risultato
}

/**
 * Importa i dati di un mostro da una pagina web (sola lettura). Non scrive nulla sul
 * sito di origine: scarica la pagina con richieste GET anonime e ne analizza il testo.
 * I dati restituiti vanno comunque rivisti dall'utente prima di salvare, perché
 * l'estrazione è euristica e non garantita su ogni sito.
 */
export async function importaMostroDaUrl(url: string): Promise<DatiMostroImportati> {
  const avvisi: string[] = []

  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    throw new Error('Il link non è un URL valido.')
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Sono supportati solo link http/https.')
  }

  const [testoLettore, html] = await Promise.all([scaricaTestoLettore(url), scaricaHtmlPagina(url)])
  const testoGrezzo = testoLettore ?? (html ? htmlInTesto(html) : undefined)
  if (!testoGrezzo) {
    throw new Error('Non sono riuscito a leggere la pagina indicata: controlla il link o riprova più tardi.')
  }
  const righe = normalizzaRighe(testoGrezzo)

  const nome = (html && estraiTitoloDaHtml(html)) || estraiTitoloDaMarkdown(testoGrezzo)
  const urlFoto = (html && estraiImmagineDaHtml(html, url)) || estraiImmagineDaMarkdown(testoGrezzo, url)
  let foto: string | undefined
  if (urlFoto) {
    foto = await scaricaFotoComeDataUrl(urlFoto)
    if (!foto) {
      // Non sono riuscito a scaricare i byte dell'immagine (es. il sito non permette
      // richieste da altre origini): uso comunque il link diretto, che l'app può
      // mostrare normalmente, ma che richiede una connessione a internet attiva.
      foto = urlFoto
      avvisi.push(
        "Non sono riuscito a scaricare l'immagine per salvarla nell'app: ho collegato il link diretto al sito, che funziona ma richiede una connessione a internet per essere visualizzato. Se preferisci, puoi caricarla a mano.",
      )
    }
  }

  const tagliaGrezza = estraiCampo(righe, ['taglia'])

  const dati: DatiMostroImportati = {
    nome,
    foto,
    taglia: normalizzaTaglia(tagliaGrezza) ?? tagliaGrezza,
    tipo: estraiCampo(righe, ['tipo']),
    allineamento: estraiCampo(righe, ['allineamento']),
    ca: estraiCampo(righe, ['classe armatura', 'ca']),
    hp: estraiCampo(righe, ['punti ferita', 'tiri ferita', 'hp']),
    velocita: estraiCampo(righe, ['velocità', 'velocita']),
    sfida: estraiCampo(righe, ['grado di sfida', 'sfida']),
    statistiche: estraiCaratteristiche(righe),
    tiriSalvezza: estraiCampo(righe, ['tiri salvezza']),
    abilita: estraiCampo(righe, ['abilità', 'abilita', 'competenze']),
    vulnerabilita: estraiCampo(righe, ['vulnerabilità', 'vulnerabilita']),
    resistenze: estraiCampo(righe, ['resistenze']),
    immunitaDanno: estraiCampo(righe, ['immunità ai danni', 'immunita ai danni']),
    immunitaCondizione: estraiCampo(righe, ['immunità alle condizioni', 'immunita alle condizioni']),
    sensi: estraiCampo(righe, ['sensi']),
    linguaggi: estraiCampo(righe, ['linguaggi']),
    tratti: estraiSezione(righe, ['tratti']),
    azioni: estraiSezione(righe, ['azioni']),
    reazioni: estraiSezione(righe, ['reazioni']),
    azioniLeggendarie: estraiSezione(righe, ['azioni leggendarie']),
    avvisi,
  }

  if (!dati.nome) avvisi.push('Non sono riuscito a identificare il nome: controllalo e completalo a mano.')
  if (!dati.hp) avvisi.push('Non sono riuscito a identificare i punti ferita.')
  if (!dati.ca) avvisi.push('Non sono riuscito a identificare la classe armatura.')
  if (!urlFoto) avvisi.push("Non ho trovato un'immagine nella pagina.")

  return dati
}
