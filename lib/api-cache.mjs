/**
 * Client cache for GET endpoints: in-memory for the SPA session plus a
 * per-tab sessionStorage mirror so a reload keeps warm data.
 *
 * Entries go through two windows:
 *  - fresh: served without any network request (TTL from the call site)
 *  - stale: served immediately while a background revalidation refreshes
 *    the entry (API_CACHE_TTL.STALE_MS). Subscribers are notified when the
 *    revalidation succeeds.
 *
 * Mutations must call invalidateApiCache for the prefixes they affect, and
 * the cache must be cleared on logout/login so one account never sees
 * another's data.
 */

/** @typedef {object} CachedResponseData
 * @property {number} status
 * @property {string} statusText
 * @property {[string, string][]} headers
 * @property {string} body
 */

/** @typedef {object} CacheEntry
 * @property {number} expiresAt
 * @property {number} staleUntil
 * @property {number} ttlMs
 * @property {Promise<CachedResponseData>} promise
 * @property {CachedResponseData | undefined} data
 * @property {boolean} revalidating
 */

/** @typedef {(json: unknown, url: string) => void} ApiCacheListener */

/** @type {{ SHORT_MS: number; LONG_MS: number; STALE_MS: number }} */
export const API_CACHE_TTL = {
  SHORT_MS: 30_000,
  LONG_MS: 60_000,
  STALE_MS: 5 * 60_000,
};

const STORAGE_PREFIX = 'api-cache:v1:';
const MAX_PERSISTED_BODY = 512 * 1024;

/** @type {Map<string, CacheEntry>} */
const cache = new Map();

/** @type {Map<string, Set<ApiCacheListener>>} */
const listeners = new Map();

const NULL_BODY_STATUSES = new Set([101, 103, 204, 205, 304]);

function getStorage() {
  try {
    if (typeof sessionStorage === 'undefined') return null;
    return sessionStorage;
  } catch {
    return null;
  }
}

/** @param {CachedResponseData} data @returns {Response} */
function toResponse(data) {
  return new Response(NULL_BODY_STATUSES.has(data.status) ? null : data.body, {
    status: data.status,
    statusText: data.statusText,
    headers: data.headers,
  });
}

/** @param {string} key @param {string} prefix */
function matchesPrefix(key, prefix) {
  return key === prefix || key.startsWith(`${prefix}?`) || key.startsWith(`${prefix}/`);
}

/** @param {string} url */
function removePersisted(url) {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_PREFIX + url);
  } catch {
    // Storage unavailable: nothing to clean up.
  }
}

/** @param {string} url @param {CacheEntry} entry */
function persist(url, entry) {
  const storage = getStorage();
  if (!storage || !entry.data || entry.data.status >= 400) return;
  if (entry.data.body.length > MAX_PERSISTED_BODY) return;
  try {
    storage.setItem(STORAGE_PREFIX + url, JSON.stringify({
      expiresAt: entry.expiresAt,
      staleUntil: entry.staleUntil,
      ttlMs: entry.ttlMs,
      data: entry.data,
    }));
  } catch {
    // Quota exceeded or storage disabled: the in-memory cache still works.
  }
}

/** @param {string} url @returns {CacheEntry | null} */
function hydrate(url) {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_PREFIX + url);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const valid = parsed
      && typeof parsed.expiresAt === 'number'
      && typeof parsed.staleUntil === 'number'
      && typeof parsed.ttlMs === 'number'
      && parsed.data
      && typeof parsed.data.status === 'number'
      && typeof parsed.data.body === 'string';
    if (!valid || parsed.staleUntil <= Date.now() || parsed.data.status >= 400) {
      storage.removeItem(STORAGE_PREFIX + url);
      return null;
    }
    /** @type {CacheEntry} */
    const entry = {
      expiresAt: parsed.expiresAt,
      staleUntil: parsed.staleUntil,
      ttlMs: parsed.ttlMs,
      promise: Promise.resolve(parsed.data),
      data: parsed.data,
      revalidating: false,
    };
    cache.set(url, entry);
    return entry;
  } catch {
    return null;
  }
}

/** @param {string} url @returns {CacheEntry | undefined} */
function getEntry(url) {
  return cache.get(url) ?? hydrate(url) ?? undefined;
}

/** @param {string} url @param {CachedResponseData} data */
function notify(url, data) {
  const set = listeners.get(url);
  if (!set || set.size === 0) return;
  let json;
  try {
    json = JSON.parse(data.body);
  } catch {
    return;
  }
  for (const listener of [...set]) {
    try {
      listener(json, url);
    } catch {
      // A broken listener must not break the cache.
    }
  }
}

/** @param {string} url @param {RequestInit | undefined} init @returns {Promise<CachedResponseData>} */
async function fetchData(url, init) {
  const response = await fetch(url, init);
  return {
    status: response.status,
    statusText: response.statusText,
    headers: [...response.headers.entries()],
    body: await response.text(),
  };
}

/**
 * Refresh an expired entry in the background, keeping the old data on
 * failure. Results are discarded when the entry was invalidated meanwhile.
 *
 * @param {string} url
 * @param {CacheEntry} entry
 * @param {RequestInit} [init]
 */
function revalidate(url, entry, init) {
  if (entry.revalidating) return;
  entry.revalidating = true;
  fetchData(url, init)
    .then((data) => {
      if (cache.get(url) !== entry) return;
      if (data.status >= 400) return;
      const now = Date.now();
      entry.data = data;
      entry.promise = Promise.resolve(data);
      entry.expiresAt = now + entry.ttlMs;
      entry.staleUntil = entry.expiresAt + API_CACHE_TTL.STALE_MS;
      persist(url, entry);
      notify(url, data);
    })
    .catch(() => {
      // Keep serving the stale data; the next access retries.
    })
    .finally(() => {
      entry.revalidating = false;
    });
}

/**
 * Revalidate every expired but still servable entry, e.g. when the tab
 * becomes visible again after another admin may have changed data.
 */
export function revalidateApiCache() {
  const now = Date.now();
  for (const [url, entry] of cache) {
    if (!entry.data || entry.data.status >= 400) continue;
    if (now >= entry.expiresAt && now < entry.staleUntil) revalidate(url, entry);
  }
}

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') revalidateApiCache();
  });
}

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('focus', revalidateApiCache);
}

/**
 * Fetch a GET URL through the cache. Concurrent calls for the same URL
 * share one request. Fresh entries are returned as-is; stale entries are
 * returned immediately while a background revalidation runs. Error
 * responses and network failures are never kept, so the next call retries.
 * Non-GET requests and explicit `cache: 'no-store'` bypass the cache.
 *
 * @param {string} url
 * @param {number} ttlMs
 * @param {RequestInit} [init]
 * @returns {Promise<Response>}
 */
export async function cachedFetch(url, ttlMs, init) {
  const method = init?.method?.toUpperCase() ?? 'GET';
  if (method !== 'GET' || init?.cache === 'no-store') {
    return fetch(url, init);
  }

  const entry = getEntry(url);
  if (entry && Date.now() < entry.expiresAt) {
    return toResponse(await entry.promise);
  }
  if (entry && entry.data && entry.data.status < 400 && Date.now() < entry.staleUntil) {
    revalidate(url, entry, init);
    return toResponse(entry.data);
  }

  const now = Date.now();
  /** @type {CacheEntry} */
  const fresh = {
    expiresAt: now + ttlMs,
    staleUntil: now + ttlMs + API_CACHE_TTL.STALE_MS,
    ttlMs,
    promise: fetchData(url, init),
    data: undefined,
    revalidating: false,
  };
  fresh.promise.then((data) => {
    if (cache.get(url) !== fresh) return;
    fresh.data = data;
    if (data.status >= 400) {
      cache.delete(url);
      removePersisted(url);
      return;
    }
    const completedAt = Date.now();
    fresh.expiresAt = completedAt + ttlMs;
    fresh.staleUntil = fresh.expiresAt + API_CACHE_TTL.STALE_MS;
    persist(url, fresh);
  }).catch(() => {
    // The caller awaits the original promise and handles the rejection.
  });
  cache.set(url, fresh);

  try {
    return toResponse(await fresh.promise);
  } catch (error) {
    if (cache.get(url) === fresh) {
      cache.delete(url);
      removePersisted(url);
    }
    throw error;
  }
}

/**
 * Whether a servable (fresh or stale) successful response for the URL is
 * already available synchronously. Use to initialise component state from
 * the cache so a revisited page renders data on the first paint instead of
 * a skeleton.
 *
 * @param {string} url
 * @returns {boolean}
 */
export function hasCachedFetch(url) {
  const entry = getEntry(url);
  if (!entry || !entry.data || entry.data.status >= 400) return false;
  return Date.now() < entry.staleUntil;
}

/**
 * Synchronously parse the cached response body for the URL, or null when
 * there is no servable successful cached response.
 *
 * @param {string} url
 * @returns {unknown}
 */
export function peekCachedJson(url) {
  const entry = getEntry(url);
  if (!entry?.data || entry.data.status >= 400 || Date.now() >= entry.staleUntil) return null;
  try {
    return JSON.parse(entry.data.body);
  } catch {
    return null;
  }
}

/**
 * Subscribe to background revalidations for one URL. The listener receives
 * the parsed JSON body and the URL. Returns an unsubscribe function.
 *
 * @param {string} url
 * @param {ApiCacheListener} listener
 * @returns {() => void}
 */
export function subscribeApiCache(url, listener) {
  let set = listeners.get(url);
  if (!set) {
    set = new Set();
    listeners.set(url, set);
  }
  set.add(listener);
  return () => {
    const current = listeners.get(url);
    if (!current) return;
    current.delete(listener);
    if (current.size === 0) listeners.delete(url);
  };
}

/**
 * Drop every cached URL equal to a prefix or starting with `prefix?` or
 * `prefix/`, e.g. '/api/customers' clears '/api/customers?archived=true'.
 *
 * @param {string | string[]} prefixes
 */
export function invalidateApiCache(prefixes) {
  const list = Array.isArray(prefixes) ? prefixes : [prefixes];
  for (const key of [...cache.keys()]) {
    if (list.some((prefix) => matchesPrefix(key, prefix))) cache.delete(key);
  }

  const storage = getStorage();
  if (!storage) return;
  try {
    const keys = [];
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (key && key.startsWith(STORAGE_PREFIX)) keys.push(key);
    }
    for (const storageKey of keys) {
      const url = storageKey.slice(STORAGE_PREFIX.length);
      if (list.some((prefix) => matchesPrefix(url, prefix))) storage.removeItem(storageKey);
    }
  } catch {
    // Storage unavailable: memory cache was already cleared.
  }
}

/** Empty the whole cache. Call on logout and on login. */
export function clearApiCache() {
  cache.clear();
  const storage = getStorage();
  if (!storage) return;
  try {
    const keys = [];
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (key && key.startsWith(STORAGE_PREFIX)) keys.push(key);
    }
    for (const key of keys) storage.removeItem(key);
  } catch {
    // Storage unavailable: memory cache was already cleared.
  }
}
