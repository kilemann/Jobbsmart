import { liveQuery } from 'dexie'
import { onUnmounted, ref, watch, type Ref, type WatchSource } from 'vue'

/**
 * Kjører en databasespørring og oppdaterer resultatet automatisk
 * når dataene endres. `deps` kjører spørringen på nytt når de endres (f.eks. søketekst).
 */
export function useLive<T>(query: () => Promise<T>, initial: T, deps: WatchSource[] = []): { data: Ref<T>; loaded: Ref<boolean> } {
  const data = ref(initial) as Ref<T>
  const loaded = ref(false)
  let sub: { unsubscribe(): void } | undefined

  function start() {
    sub?.unsubscribe()
    sub = liveQuery(query).subscribe({
      next: (v) => {
        data.value = v
        loaded.value = true
      },
      error: (e) => console.error(e),
    })
  }

  start()
  if (deps.length) watch(deps, start)
  onUnmounted(() => sub?.unsubscribe())
  return { data, loaded }
}
