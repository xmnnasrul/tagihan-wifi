
/** @typedef {{ expiresAt: number, value: unknown, tags: string[], size: number }} ServerCacheEntry */

export const SERVER_CACHE_TTL = {
  SHORT_MS: 10_000,
  LONG_MS: 30_000,
};

const MAX_ENTRIES = 500;
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_KEY_LENGTH = 512;

/** @type {Map<string, ServerCacheEntry>} */
const store = new Map();

/** @type {Map<string, Promise<unknown>>} */
const inflight = new Map();

let totalBytes = 0;
let generation = 0;

function entrySize(value) {
  try {
    return JSON.stringify(value)?.length ?? 0;
  } catch {
    return MAX_BYTES;
  }
}

/** @param {string} key */
function deleteEntry(key) {
  const entry = store.get(key);
  if (!entry) return;
  totalBytes -= entry.size;
  store.delete(key);
}

function sweep() {
  const now = Date.now();
  for (const [key, entry] of store) {
    if (entry.expiresAt <= now) deleteEntry(key);
  }
}

function evict() {
  while (store.size > MAX_ENTRIES || totalBytes > MAX_BYTES) {
    const oldest = store.keys().next();
    if (oldest.done) break;
    deleteEntry(oldest.value);
  }
}

/**
 * Run the loader through the cache. Concurrent misses for the same key
 * share one loader call. A loader that started before an invalidation is
 * never stored, so a mutation cannot be overwritten by a stale read.
 * The store is bounded by entry count and bytes (LRU eviction); long keys
 * and oversized values are not cached.
 *
 * @template T
 * @param {string} key
 * @param {string[]} tags
 * @param {number} ttlMs
 * @param {() => Promise<T>} loader
 * @returns {Promise<T>}
 */
export async function cachedServerQuery(key, tags, ttlMs, loader) {
  if (key.length > MAX_KEY_LENGTH) return loader();

  const hit = store.get(key);
  if (hit && hit.expiresAt > Date.now()) {
    store.delete(key);
    store.set(key, hit);
    return /** @type {T} */ (hit.value);
  }
  if (hit) deleteEntry(key);

  const pending = inflight.get(key);
  if (pending) return /** @type {Promise<T>} */ (pending);

  const startedGeneration = generation;
  const promise = (async () => {
    try {
      const value = await loader();
      if (startedGeneration === generation) {
        const size = entrySize(value);
        if (size <= MAX_BYTES) {
          deleteEntry(key);
          store.set(key, { expiresAt: Date.now() + ttlMs, value, tags, size });
          totalBytes += size;
          if (store.size > MAX_ENTRIES || totalBytes > MAX_BYTES) evict();
        }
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
    if (entry.tags.some((tag) => wanted.has(tag))) deleteEntry(key);
  }
}

export function clearServerCache() {
  generation += 1;
  store.clear();
  inflight.clear();
  totalBytes = 0;
}
