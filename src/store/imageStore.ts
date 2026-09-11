const DB_NAME = 'dnd-master-images'
const STORE_NAME = 'images'
const DB_VERSION = 1

/**
 * Le immagini caricate dall'utente (in particolare gli sfondi delle mappe,
 * che una volta convertiti in base64 possono pesare svariati MB) non
 * vengono più incorporate direttamente nelle collezioni salvate in
 * localStorage: quel meccanismo ha una quota di pochi MB per origine, e un
 * suo superamento (silenzioso: vedi useCollection.ts) faceva sparire i dati
 * al riavvio e impediva che arrivassero alla finestra spettatore (che li
 * legge da localStorage in una scheda separata). Le immagini vengono
 * invece salvate qui, in IndexedDB, la cui quota è molto più ampia; le
 * collezioni "leggere" continuano a vivere in localStorage e si limitano a
 * referenziare l'immagine tramite un id (vedi hooks/useStoredImage.ts).
 */

let dbPromise: Promise<IDBDatabase> | null = null

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION)
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE_NAME)) {
          req.result.createObjectStore(STORE_NAME)
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }
  return dbPromise
}

// Cache in memoria: evita un giro su IndexedDB (asincrono) per un'immagine
// appena salvata o già letta in questa sessione della pagina.
const cache = new Map<string, string>()

export function getCachedImage(id: string): string | undefined {
  return cache.get(id)
}

export async function saveImage(id: string, dataUrl: string): Promise<void> {
  cache.set(id, dataUrl)
  try {
    const db = await openDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).put(dataUrl, id)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } catch (err) {
    console.warn(`Impossibile salvare l'immagine "${id}" in IndexedDB`, err)
  }
}

export async function loadImage(id: string): Promise<string | undefined> {
  const cached = cache.get(id)
  if (cached) return cached
  try {
    const db = await openDb()
    const value = await new Promise<string | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const req = tx.objectStore(STORE_NAME).get(id)
      req.onsuccess = () => resolve(req.result as string | undefined)
      req.onerror = () => reject(req.error)
    })
    if (value) cache.set(id, value)
    return value
  } catch (err) {
    console.warn(`Impossibile leggere l'immagine "${id}" da IndexedDB`, err)
    return undefined
  }
}

export async function deleteImage(id: string): Promise<void> {
  cache.delete(id)
  try {
    const db = await openDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).delete(id)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } catch (err) {
    console.warn(`Impossibile eliminare l'immagine "${id}" da IndexedDB`, err)
  }
}
