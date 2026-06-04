// Cache mémoire côté client avec TTL + déduplication des requêtes simultanées.
//
// Pourquoi pas `cache()` de React ni `unstable_cache` de next/cache ?
// Ces deux APIs sont réservées aux Server Components / Route Handlers.
// Ce projet charge les données dans des composants "use client" via des hooks,
// donc on implémente l'équivalent côté navigateur :
//   - TTL : évite de refetch les mêmes données à chaque navigation.
//   - In-flight dedup : deux hooks qui demandent la même clé en même temps
//     partagent la même promesse (un seul appel réseau).

interface CacheEntry<T> {
  value: T
  expiresAt: number
}

const store = new Map<string, CacheEntry<unknown>>()
const inflight = new Map<string, Promise<unknown>>()

// Durées de revalidation recommandées (ms).
export const TTL = {
  // Données peu changeantes (entrepôts, produits, utilisateurs).
  STATIC: 60_000,
  // Données volatiles (alertes, mouvements, KPIs).
  DYNAMIC: 10_000,
} as const

export function cachedQuery<T>(
  key: string,
  ttlMs: number,
  fetcher: () => Promise<T>
): Promise<T> {
  const now = Date.now()

  const hit = store.get(key) as CacheEntry<T> | undefined
  if (hit && hit.expiresAt > now) {
    return Promise.resolve(hit.value)
  }

  const pending = inflight.get(key) as Promise<T> | undefined
  if (pending) return pending

  const promise = fetcher()
    .then((value) => {
      store.set(key, { value, expiresAt: Date.now() + ttlMs })
      inflight.delete(key)
      return value
    })
    .catch((error) => {
      inflight.delete(key)
      throw error
    })

  inflight.set(key, promise)
  return promise
}

// Invalide le cache. Sans argument : tout vider. Avec préfixe : ciblé.
// Appelé après chaque mutation pour garantir des données fraîches.
export function invalidateCache(prefix?: string): void {
  if (!prefix) {
    store.clear()
    return
  }
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) store.delete(key)
  }
}
