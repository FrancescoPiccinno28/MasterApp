import { useCallback, useLayoutEffect, useRef, useState } from 'react'

interface PinchZoomOptions {
  min?: number
  max?: number
}

interface PendingAnchor {
  // Punto del contenuto (in unità "naturali", cioè a zoom 1) che deve
  // restare fermo sotto il cursore/le dita dopo il cambio di zoom.
  naturalX: number
  naturalY: number
  // Posizione a schermo del punto (relativa al contenitore).
  clientX: number
  clientY: number
}

/**
 * Zoom con "pizzico": due dita su un touchscreen, oppure il gesto di pinch
 * di un trackpad (che i browser riportano come evento wheel con ctrlKey).
 * Lo zoom è ancorato al punto sotto il cursore/le dita — come su una mappa
 * vera — non all'angolo del contenuto: dopo ogni variazione la posizione di
 * scroll del contenitore viene corretta perché quel punto resti visivamente
 * fermo. Restituisce una ref callback da applicare al contenitore
 * scrollabile da zoommare: usa una ref callback (non useRef+useEffect) così
 * i listener vengono ri-agganciati correttamente anche quando l'elemento
 * viene smontato/rimontato (es. passando dal gestore mappe all'editor di
 * una mappa specifica).
 */
export function usePinchZoom(options: PinchZoomOptions = {}) {
  const { min = 0.25, max = 4 } = options
  const [zoom, setZoom] = useState(1)
  const zoomRef = useRef(1)
  zoomRef.current = zoom

  const elRef = useRef<HTMLElement | null>(null)
  const pendingAnchor = useRef<PendingAnchor | null>(null)

  const pinchStartDistance = useRef<number | null>(null)
  const pinchStartZoom = useRef(1)
  const pinchAnchorNatural = useRef<{ naturalX: number; naturalY: number } | null>(null)
  const cleanupRef = useRef<(() => void) | null>(null)

  const clamp = useCallback((z: number) => Math.min(max, Math.max(min, z)), [min, max])

  // Dopo ogni cambio di zoom, se c'è un punto di ancoraggio in sospeso
  // correggi lo scroll per tenerlo fermo sotto il cursore/le dita. Va fatto
  // in un layout effect (prima che il browser dipinga) per evitare uno
  // sfarfallio visibile, e solo dopo che il contenitore ha già la nuova
  // dimensione scalata nel DOM (il layout effect gira dopo le mutazioni del
  // render che ha causato questo cambio di zoom).
  useLayoutEffect(() => {
    const el = elRef.current
    const anchor = pendingAnchor.current
    if (!el || !anchor) return
    el.scrollLeft = anchor.naturalX * zoom - anchor.clientX
    el.scrollTop = anchor.naturalY * zoom - anchor.clientY
    pendingAnchor.current = null
  }, [zoom])

  const attach = useCallback(
    (el: HTMLElement) => {
      const distance = (touches: TouchList) => {
        const a = touches[0]
        const b = touches[1]
        return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
      }
      const midpoint = (touches: TouchList) => {
        const a = touches[0]
        const b = touches[1]
        return { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 }
      }

      const handleWheel = (e: WheelEvent) => {
        if (!e.ctrlKey) return
        e.preventDefault()
        const rect = el.getBoundingClientRect()
        const clientX = e.clientX - rect.left
        const clientY = e.clientY - rect.top
        const newZoom = clamp(zoomRef.current * Math.exp(-e.deltaY * 0.01))
        pendingAnchor.current = {
          naturalX: (el.scrollLeft + clientX) / zoomRef.current,
          naturalY: (el.scrollTop + clientY) / zoomRef.current,
          clientX,
          clientY,
        }
        setZoom(newZoom)
      }

      const handleTouchStart = (e: TouchEvent) => {
        if (e.touches.length === 2) {
          pinchStartDistance.current = distance(e.touches)
          pinchStartZoom.current = zoomRef.current
          const { x, y } = midpoint(e.touches)
          const rect = el.getBoundingClientRect()
          pinchAnchorNatural.current = {
            naturalX: (el.scrollLeft + (x - rect.left)) / zoomRef.current,
            naturalY: (el.scrollTop + (y - rect.top)) / zoomRef.current,
          }
        }
      }

      const handleTouchMove = (e: TouchEvent) => {
        if (e.touches.length === 2 && pinchStartDistance.current && pinchAnchorNatural.current) {
          e.preventDefault()
          const ratio = distance(e.touches) / pinchStartDistance.current
          const newZoom = clamp(pinchStartZoom.current * ratio)
          const { x, y } = midpoint(e.touches)
          const rect = el.getBoundingClientRect()
          pendingAnchor.current = {
            naturalX: pinchAnchorNatural.current.naturalX,
            naturalY: pinchAnchorNatural.current.naturalY,
            clientX: x - rect.left,
            clientY: y - rect.top,
          }
          setZoom(newZoom)
        }
      }

      const handleTouchEnd = (e: TouchEvent) => {
        if (e.touches.length < 2) {
          pinchStartDistance.current = null
          pinchAnchorNatural.current = null
        }
      }

      el.addEventListener('wheel', handleWheel, { passive: false })
      el.addEventListener('touchstart', handleTouchStart, { passive: false })
      el.addEventListener('touchmove', handleTouchMove, { passive: false })
      el.addEventListener('touchend', handleTouchEnd)

      return () => {
        el.removeEventListener('wheel', handleWheel)
        el.removeEventListener('touchstart', handleTouchStart)
        el.removeEventListener('touchmove', handleTouchMove)
        el.removeEventListener('touchend', handleTouchEnd)
      }
    },
    [clamp],
  )

  const ref = useCallback(
    (el: HTMLElement | null) => {
      cleanupRef.current?.()
      cleanupRef.current = null
      elRef.current = el
      if (el) {
        cleanupRef.current = attach(el)
      }
    },
    [attach],
  )

  const resetZoom = useCallback(() => setZoom(1), [])

  return { zoom, ref, resetZoom }
}
