export interface StorageInfo {
  usage?: number
  quota?: number
  persisted?: boolean
}

export async function getStorageInfo(): Promise<StorageInfo> {
  const info: StorageInfo = {}
  if (navigator.storage?.estimate) {
    const e = await navigator.storage.estimate()
    info.usage = e.usage
    info.quota = e.quota
  }
  if (navigator.storage?.persisted) info.persisted = await navigator.storage.persisted()
  return info
}

/** Ber nettleseren om varig lagring, så dataene ikke slettes når plassen blir knapp. */
export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false
  if (await navigator.storage.persisted()) return true
  return navigator.storage.persist()
}

/** Sant når appen kjører installert fra hjemskjermen. */
export function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean }
  return window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true
}
