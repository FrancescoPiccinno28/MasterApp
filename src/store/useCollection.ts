import { useCallback, useSyncExternalStore } from 'react'
import type { BaseEntity } from '../types'

type Listener = () => void

function loadFromStorage<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return []
    return JSON.parse(raw) as T[]
  } catch {
    return []
  }
}

function saveToStorage<T>(key: string, value: T[]) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (err) {
    // Tipicamente quota di localStorage esaurita (es. troppe immagini in
    // base64): la scrittura fallisce silenziosamente sul disco ma i dati
    // restano visibili in questa scheda finché non viene ricaricata, quindi
    // segnaliamolo in console per poterlo diagnosticare.
    console.warn(`Impossibile salvare "${key}" in localStorage`, err)
  }
}

/**
 * Un piccolo store esterno condiviso per ogni chiave di storage: tutti i componenti
 * che leggono la stessa collezione (es. la Sidebar e la pagina Calendario) condividono
 * gli stessi dati e si aggiornano insieme, senza bisogno di ricaricare la pagina.
 */
class CollectionStore<T> {
  private key: string
  private data: T[]
  private listeners = new Set<Listener>()

  constructor(key: string) {
    this.key = key
    this.data = loadFromStorage<T>(key)
    // Ascolta i cambiamenti fatti da ALTRE schede/finestre (es. la finestra
    // spettatore aperta a parte) per restare sincronizzati senza ricaricare.
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', this.handleStorageEvent)
    }
  }

  private handleStorageEvent = (e: StorageEvent) => {
    if (e.key !== this.key) return
    this.data = loadFromStorage<T>(this.key)
    this.listeners.forEach((listener) => listener())
  }

  getSnapshot = (): T[] => this.data

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  setAll(next: T[]) {
    this.data = next
    saveToStorage(this.key, next)
    this.listeners.forEach((listener) => listener())
  }
}

const stores = new Map<string, CollectionStore<unknown>>()

function getStore<T>(key: string): CollectionStore<T> {
  let store = stores.get(key) as CollectionStore<T> | undefined
  if (!store) {
    store = new CollectionStore<T>(key)
    stores.set(key, store as CollectionStore<unknown>)
  }
  return store
}

export function useCollection<T extends BaseEntity>(storageKey: string) {
  const store = getStore<T>(storageKey)
  const items = useSyncExternalStore(store.subscribe, store.getSnapshot)

  const add = useCallback(
    (item: Omit<T, 'id' | 'dataCreazione' | 'dataAggiornamento'>) => {
      const now = new Date().toISOString()
      const newItem = {
        ...item,
        id: crypto.randomUUID(),
        dataCreazione: now,
        dataAggiornamento: now,
      } as T
      store.setAll([newItem, ...store.getSnapshot()])
      return newItem
    },
    [store],
  )

  const update = useCallback(
    (id: string, patch: Partial<T>) => {
      store.setAll(
        store
          .getSnapshot()
          .map((it) =>
            it.id === id ? { ...it, ...patch, dataAggiornamento: new Date().toISOString() } : it,
          ),
      )
    },
    [store],
  )

  const remove = useCallback(
    (id: string) => {
      store.setAll(store.getSnapshot().filter((it) => it.id !== id))
    },
    [store],
  )

  return { items, add, update, remove }
}
