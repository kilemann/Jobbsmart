import { onUnmounted } from 'vue'

/** Lager URL-er for Blob-bilder og frigjør dem når skjermen lukkes. */
export function useObjectUrls() {
  const cache = new Map<Blob, string>()
  function url(blob: Blob): string {
    let u = cache.get(blob)
    if (!u) {
      u = URL.createObjectURL(blob)
      cache.set(blob, u)
    }
    return u
  }
  onUnmounted(() => {
    cache.forEach((u) => URL.revokeObjectURL(u))
    cache.clear()
  })
  return { url }
}
