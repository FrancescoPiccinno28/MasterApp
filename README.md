**English** · [Italiano](#versione-italiana)

# MasterApp — campaign manager for Dungeon Masters

A **local** web application for running a *Dungeons & Dragons* (5th edition) campaign. It keeps quests, journal, characters, locations, items, spells and notes in one place and, during the session, provides an **interactive map** (virtual tabletop) with fog of war, tokens, turn-based combat and a **separate player view** for a second monitor.

Built with **React 19**, **TypeScript**, **Vite** and **Tailwind CSS**. It has no backend and no accounts: it runs entirely in the browser and the data stays on your computer.

## Legal notice

This is a **hobby project** with no commercial purpose, **not affiliated with, sponsored or endorsed** by Wizards of the Coast. *Dungeons & Dragons*, *D&D* and the related trademarks, rules and content belong to their respective owners. The repository contains **only original source code**: no rulebooks, monster stat blocks, spells or artwork. Campaign content is entered by the user and stays on their computer.

## Features

**Campaign management** — overview, quests with status, dated journal, in-game calendar and clock, player and non-player character sheets with links between characters, factions, locations with sub-areas, items and weapons, spells, free notes and per-session notes, story ideas, pre-built encounters, read-aloud scenes, loading cards and an image gallery.

**Map Mode (virtual tabletop)**

- Maps with background images, organised in groups, and an adjustable grid (size, offset, metres or feet).
- Tokens for characters, monsters and objects, sized by D&D creature size, with standard conditions and the option to hide them from players.
- Combat sidebar with initiative, turn order and hit points.
- Freehand **fog of war** (brush and eraser), area overlays (circle, cone, rectangle) and a laser pointer.
- DM-only numbered map notes, a monster bestiary and one-click encounters.

**Player view** — a second browser window for a monitor or projector that never shows DM controls. Tokens moved in one window update **in real time** in the other: the two windows are kept in sync through the `BroadcastChannel` API and `localStorage`.

## Getting started

Requires [Node.js](https://nodejs.org/) 20.19 or later.

```bash
npm install
npm run dev
```

Open the address shown in the terminal (usually <http://localhost:5173>).

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build for production into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run oxlint |

## Data and privacy

The repository contains no database or campaign data: the app starts empty. Collections are saved in `localStorage` and uploaded images in **IndexedDB**. Clearing the site data in the browser deletes the campaign. The only network request is the optional import of a monster sheet from a web page, which sends the page address to public read-only services (`r.jina.ai`, with `api.allorigins.win` as fallback).

## Project structure

```
src/
├── main.tsx · App.tsx   Entry point, routes and layout
├── pages/               One page per section (Quests, Journal, Locations, MapMode, SpectatorView…)
├── components/          Shared components (sidebar, generic CRUD, tokens, fog, overlays…)
├── store/               State and persistence: localStorage, IndexedDB, sync channels with the player view
├── hooks/ · types/ · constants/ · utils/
```

---

<a id="versione-italiana"></a>

## Versione italiana

### MasterApp — gestionale per Dungeon Master

Applicazione web **locale** per chi dirige una campagna di *Dungeons & Dragons* (5ª edizione): tiene in un unico posto quest, diario, personaggi, luoghi, oggetti, incantesimi e appunti, e offre durante la sessione una **mappa interattiva** (virtual tabletop) con nebbia di guerra, token, combattimento a turni e una **schermata separata per i giocatori** da mostrare su un secondo monitor.

Realizzata con **React 19**, **TypeScript**, **Vite** e **Tailwind CSS**. Non ha backend né account: funziona interamente nel browser e i dati restano sul tuo computer.

---

## ⚠️ Avviso legale

Questo è un **progetto amatoriale, realizzato per diletto**, senza scopo commerciale e **non affiliato, sponsorizzato né approvato** da Wizards of the Coast.

*Dungeons & Dragons*, *D&D* e i relativi marchi, regole, mostri, ambientazioni e illustrazioni sono di proprietà dei rispettivi titolari dei diritti (Wizards of the Coast LLC / Hasbro). L'autore non vanta alcun diritto su di essi.

- Il repository contiene **solo codice sorgente originale**: **non include** manuali, schede di mostri, incantesimi, illustrazioni o altro materiale protetto.
- I contenuti della campagna (personaggi, mappe, immagini, testi) li inserisci tu e restano sul tuo computer: usa solo materiale di cui hai i diritti.
- Se sei titolare di diritti e ritieni che qualcosa in questo repository li violi, apri una *issue*: il contenuto segnalato sarà rimosso tempestivamente.

---

## Funzionalità

### Gestione della campagna

| Sezione | Cosa permette di fare |
| --- | --- |
| **Panoramica** | Riepilogo della campagna: conteggi delle sezioni, missioni attive e ultime voci di diario |
| **Quest** | Missioni con obiettivi, descrizione, ricompensa e stato (attiva, completata, fallita, in pausa) |
| **Diario** | Voci di diario datate della campagna |
| **Calendario** | Orologio di gioco (giorno e ora) ed elenco degli eventi; il prossimo evento è sempre visibile nel menu laterale |
| **PG / PNG** | Schede dei personaggi giocanti e non giocanti: statistiche, inventario, foto, fazione, backstory estesa e collegamenti tra personaggi; per i PNG anche i dati di combattimento |
| **Fazione** | Fazioni con allineamento e descrizione |
| **Luoghi** | Luoghi con sottozone, PNG presenti, quest collegate e oggetti trovabili |
| **Oggetti e Armi** | Armi, armature, oggetti e consumabili, assegnabili ai personaggi |
| **Incantesimi** | Elenco di incantesimi con livello e scuola |
| **Appunti** | Appunti liberi; la barra di sessione ne tiene uno per ogni sessione di gioco |
| **Idea** | Spunti narrativi collegabili a luoghi, PG e PNG |
| **Incontri** | Incontri pre-preparati (elenco di mostri con quantità), richiamabili con un click in Map Mode |
| **Scene** | Descrizioni pronte da leggere o riassumere ai giocatori, ritrovabili al volo anche dalla mappa |
| **Loading Cards** | Curiosità e informazioni mostrate a rotazione sullo schermo dei giocatori durante le attese |
| **Immagini** | Galleria di immagini da mostrare ai giocatori |

### Map Mode (virtual tabletop)

Una schermata a tutto schermo pensata per condurre la sessione:

- **Mappe** con immagine di sfondo, organizzabili in **gruppi** (cartelle).
- **Griglia** regolabile (dimensione, offset per allinearla a una griglia già presente sull'immagine, unità di misura in metri o piedi).
- **Token** per PG, PNG, mostri e oggetti: si trascinano sulla mappa, si ridimensionano seguendo le taglie di D&D, si possono nascondere ai giocatori e mostrano le **condizioni** standard (avvelenato, prono, ecc.).
- **Combattimento**: barra laterale per iniziativa, ordine dei turni e punti ferita.
- **Nebbia di guerra** a mano libera, con pennello e gomma, che nasconde del tutto la zona ai giocatori e per il DM resta semitrasparente.
- **Overlay d'area** (cerchio, cono, rettangolo) e **puntatore laser** con onda radar per indicare un punto.
- **Note sulla mappa**: segnalini numerati con descrizioni, visibili solo al DM.
- **Bestiario** (sezione Mostri) con schede in stile manuale dei mostri, da trascinare sulla mappa; gli **Incontri** fanno apparire un gruppo di mostri in un colpo solo.
- **Appunto rapido** da tastiera (`Cmd`/`Ctrl` + `J`) e accesso veloce alle Scene senza uscire dalla mappa.

### Modalità spettatore

Il pulsante **Modalità spettatore** apre una seconda finestra del browser, da trascinare su un secondo monitor o un proiettore. Non mostra mai sidebar o controlli del DM. Di default mostra le Loading Cards a rotazione; quando decidi di **presentare** una foto o una mappa, la sostituisce a schermo intero. I token trascinati su un lato si aggiornano in tempo reale sull'altro, e la vista mappa supporta lo zoom a pizzico.

Le due finestre comunicano tramite `BroadcastChannel` e `localStorage`, quindi devono essere nello stesso browser.

---

## Avvio

Serve [Node.js](https://nodejs.org/) 20.19 o superiore.

```bash
npm install
npm run dev
```

Apri l'indirizzo mostrato nel terminale (di norma <http://localhost:5173>).

| Comando | Cosa fa |
| --- | --- |
| `npm run dev` | Avvia il server di sviluppo |
| `npm run build` | Controlla i tipi e crea la build di produzione in `dist/` |
| `npm run preview` | Serve in locale la build di produzione |
| `npm run lint` | Esegue [oxlint](https://oxc.rs/docs/guide/usage/linter) |

---

## Dati e privacy

**Il repository non contiene alcun database né dato di campagna: all'avvio l'app è vuota e i contenuti (quest, personaggi, mappe, immagini…) li inserisce chi la usa.** Tutto ciò che inserisci resta nel tuo browser:

- le collezioni (quest, personaggi, mappe, ecc.) sono salvate in `localStorage`;
- le immagini caricate (foto e sfondi delle mappe) sono salvate in **IndexedDB**, che ha una quota molto più ampia.

Di conseguenza:

- ogni browser (e ogni indirizzo/porta) ha i propri dati: cambiando browser parti da zero;
- **cancellare i dati del sito dal browser elimina la campagna**; non c'è ancora una funzione di esportazione/backup integrata.

**Unica eccezione di rete — importazione dei mostri da pagina web (facoltativa).** Nella sezione Mostri puoi importare una scheda incollando l'indirizzo di una pagina web. In quel caso l'app invia richieste di sola lettura a servizi pubblici di terze parti (`r.jina.ai` e, come riserva, `api.allorigins.win`) che ricevono l'indirizzo della pagina indicata. Se non usi questa funzione, l'app non fa alcuna richiesta di rete. Importa solo contenuti che hai il diritto di usare.

---

## Struttura del progetto

```
src/
├── main.tsx · App.tsx   Punto di ingresso, rotte e layout
├── nav.ts               Voci del menu laterale
├── pages/               Una pagina per sezione (Quest, Diario, Luoghi, MapMode, SpectatorView…)
├── components/          Componenti condivisi (sidebar, CRUD generico, token, nebbia, overlay…)
├── store/               Stato e persistenza: collezioni su localStorage, immagini su IndexedDB,
│                        canali di sincronizzazione con la finestra spettatore
├── hooks/               Hook per immagini e zoom
├── types/               Tipi del dominio (Quest, Pg, Png, Mappa, Mostro…)
├── constants/           Condizioni, taglie e caratteristiche
└── utils/               Utilità per file, token e importazione mostri
```

---

## Tecnologie

- [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vite.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [React Router](https://reactrouter.com/) (con `HashRouter`)
- [Lucide](https://lucide.dev/) per le icone
