/**
 * Best-effort in-memory cache for GET API responses on the server.
 *
 * Each deployment instance keeps its own store, so this is a TTL cache, not
 * a source of truth: short TTLs plus tag invalidation on mutations keep it
 * close to the database. Keys must include the data owner scope so one
 * account never reads another account's cached response.
 */

/** @typedef {{ expiresAt: number, value: unknown, tags: string[] }} ServerCacheEntry */

export const SERVER_CACHE_TTL = {
  SHORT_MS: 10_000,
  LONG_MS: 30_000,
};

/** @type {Map<string, ServerCacheEntry>} */
const store = new Map();

/** @type {Map<string, Promise<unknown>>} */
const inflight = new Map();

let generation = 0;

function sweep() {
  const now = Date.now();
  for (const [key, entry] of store) {
    if (entry.expiresAt <= now) store.delete(key);
  }
}

/**
 * Run the loader through the cache. Concurrent misses for the same key
 * share one loader call. A loader that started before an invalidation is
 * never stored, so a mutation cannot be overwritten by a stale read.
 *
 * @template T
 * @param {string} key
 * @param {string[]} tags
 * @param {number} ttlMs
 * @param {() => Promise<T>} loader
 * @returns {Promise<T>}
 */
export async function cachedServerQuery(key, tags, ttlMs, loader) {
  const hit = store.get(key);
  if (hit && hit.expiresAt > Date.now()) return /** @type {T} */ (hit.value);

  const pending = inflight.get(key);
  if (pending) return /** @type {Promise<T>} */ (pending);

  const startedGeneration = generation;
  const promise = (async () => {
    try {
      const value = await loader();
      if (startedGeneration === generation) {
        store.set(key, { expiresAt: Date.now() + ttlMs, value, tags });
        if (store.size > 200) sweep();
      }
      return value;
    } finally {
      inflight.delete(key);
    }
  })();

  inflight.set(key, promise);
  return promise;
}

/**
 * Drop every cached entry that depends on one of the tags.
 *
 * @param {string | string[]} tags
 */
export function invalidateServerCache(tags) {
  generation += 1;
  const list = Array.isArray(tags) ? tags : [tags];
  const wanted = new Set(list);
  for (const [key, entry] of store) {
    if (entry.tags.some((tag) => wanted.has(tag))) store.delete(key);
  }
}

/** Empty the store. Mainly useful for tests. */
export function clearServerCache() {
  generation += 1;
  store.clear();
  inflight.clear();
}
