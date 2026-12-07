/**
 * In-memory client cache for GET endpoints.
 *
 * Lives in module memory for the duration of the SPA session, so moving
 * between pages reuses the result instead of hitting the API (and database)
 * again. It resets on a full page reload. Mutations must call
 * invalidateApiCache for the prefixes they affect, and the cache must be
 * cleared on logout/login so one account never sees another's data.
 */

/**
 * @typedef {object} CachedResponseData
 * @property {number} status
 * @property {string} statusText
 * @property {[string, string][]} headers
 * @property {string} body
 */

/**
 * @typedef {object} CacheEntry
 * @property {number} expiresAt
 * @property {Promise<CachedResponseData>} promise
 * @property {CachedResponseData | undefined} data
 */

/** @type {Readonly<{ SHORT_MS: number; LONG_MS: number }>} */
export const API_CACHE_TTL = {
  SHORT_MS: 30_000,
  LONG_MS: 60_000,
};

/** @type {Map<string, CacheEntry>} */
const cache = new Map();

const NULL_BODY_STATUSES = new Set([101, 103, 204, 205, 304]);

/** @param {CachedResponseData} data @returns {Response} */
function toResponse(data) {
  return new Response(NULL_BODY_STATUSES.has(data.status) ? null : data.body, {
    status: data.status,
    statusText: data.statusText,
    headers: data.headers,
  });
}

/**
 * Fetch a GET URL through the in-memory cache. Concurrent calls for the
 * same URL share one request. Error responses and network failures are
 * never kept, so the next call retries. Non-GET requests and explicit
 * `cache: 'no-store'` bypass the cache entirely.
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

  const existing = cache.get(url);
  if (existing && existing.expiresAt > Date.now()) {
    return toResponse(await existing.promise);
  }

  const promise = (async () => {
    const response = await fetch(url, init);
    return {
      status: response.status,
      statusText: response.statusText,
      headers: [...response.headers.entries()],
      body: await response.text(),
    };
  })();
  /** @type {CacheEntry} */
  const entry = {
    expiresAt: Date.now() + ttlMs,
    promise,
    data: undefined,
  };
  promise.then(
    (data) => {
      entry.data = data;
    },
    () => {},
  );
  cache.set(url, entry);

  try {
    const data = await entry.promise;
    if (data.status >= 400 && cache.get(url) === entry) {
      cache.delete(url);
    }
    return toResponse(data);
  } catch (error) {
    if (cache.get(url) === entry) {
      cache.delete(url);
    }
    throw error;
  }
}

/**
 * Whether a fresh, successful response for the URL is already available
 * synchronously. Use to initialise component state from the cache so a
 * revisited page renders data on the first paint instead of a skeleton.
 *
 * @param {string} url
 * @returns {boolean}
 */
export function hasCachedFetch(url) {
  const entry = cache.get(url);
  return Boolean(entry && entry.expiresAt > Date.now() && entry.data && entry.data.status < 400);
}

/**
 * Synchronously parse the cached response body for the URL, or null when
 * there is no fresh successful cached response yet.
 *
 * @param {string} url
 * @returns {unknown}
 */
export function peekCachedJson(url) {
  const entry = cache.get(url);
  if (!hasCachedFetch(url) || !entry?.data) return null;
  try {
    return JSON.parse(entry.data.body);
  } catch {
    return null;
  }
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
    if (list.some((prefix) => key === prefix || key.startsWith(`${prefix}?`) || key.startsWith(`${prefix}/`))) {
      cache.delete(key);
    }
  }
}

/** Empty the whole cache. Call on logout and on login. */
export function clearApiCache() {
  cache.clear();
}
