import { saveImage } from '../store/imageStore'

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

/**
 * Converte un file immagine in data URL e lo salva in IndexedDB (vedi
 * store/imageStore.ts) invece di incorporarlo direttamente nel record:
 * evita di far esplodere la quota di localStorage con molte foto in
 * base64 (causa nota di perdita dati al riavvio dell'app). Ritorna
 * l'id da assegnare al campo `fotoId` dell'entità.
 */
export async function fileToStoredFotoId(file: File): Promise<string> {
  const dataUrl = await fileToDataUrl(file)
  const id = crypto.randomUUID()
  await saveImage(id, dataUrl)
  return id
}
