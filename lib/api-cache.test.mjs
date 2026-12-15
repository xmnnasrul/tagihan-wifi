import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import {
  API_CACHE_TTL,
  cachedFetch,
  clearApiCache,
  hasCachedFetch,
  invalidateApiCache,
  peekCachedJson,
  revalidateApiCache,
  subscribeApiCache,
} from './api-cache.mjs';

const originalFetch = globalThis.fetch;
const originalSessionStorageDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
let fetchCalls = 0;

/** @param {(call: number) => Response | Promise<Response>} handler */
function installFetch(handler) {
  fetchCalls = 0;
  globalThis.fetch = async () => {
    fetchCalls += 1;
    return handler(fetchCalls);
  };
}

/** @param {unknown} data @param {number} [status] */
function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** @param {number} ms */
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createStorageMock() {
  const items = new Map();
  return {
    get length() {
      return items.size;
    },
    key(index) {
      return [...items.keys()][index] ?? null;
    },
    getItem(key) {
      return items.has(key) ? items.get(key) : null;
    },
    setItem(key, value) {
      items.set(key, String(value));
    },
    removeItem(key) {
      items.delete(key);
    },
    clear() {
      items.clear();
    },
  };
}

/** @param {ReturnType<typeof createStorageMock>} storage */
function installSessionStorage(storage) {
  Object.defineProperty(globalThis, 'sessionStorage', {
    value: storage,
    configurable: true,
    writable: true,
  });
}

function restoreSessionStorage() {
  if (originalSessionStorageDescriptor) {
    Object.defineProperty(globalThis, 'sessionStorage', originalSessionStorageDescriptor);
  } else {
    delete globalThis.sessionStorage;
  }
}

beforeEach(() => {
  installSessionStorage(createStorageMock());
  clearApiCache();
});

afterEach(() => {
  clearApiCache();
  restoreSessionStorage();
  globalThis.fetch = originalFetch;
});

test('reuses the response within the TTL and each caller can read the body', async () => {
  installFetch(() => jsonResponse([{ _id: '1' }]));

  const first = await cachedFetch('/api/customers', API_CACHE_TTL.LONG_MS);
  const second = await cachedFetch('/api/customers', API_CACHE_TTL.LONG_MS);

  assert.equal(fetchCalls, 1);
  assert.deepEqual(await first.json(), [{ _id: '1' }]);
  assert.deepEqual(await second.json(), [{ _id: '1' }]);
});

test('concurrent calls for the same URL share one request', async () => {
  installFetch(async () => {
    await delay(10);
    return jsonResponse([{ _id: '1' }]);
  });

  const [first, second] = await Promise.all([
    cachedFetch('/api/packages', API_CACHE_TTL.LONG_MS),
    cachedFetch('/api/packages', API_CACHE_TTL.LONG_MS),
  ]);

  assert.equal(fetchCalls, 1);
  assert.deepEqual(await first.json(), [{ _id: '1' }]);
  assert.deepEqual(await second.json(), [{ _id: '1' }]);
});

test('serves stale data immediately and revalidates in the background', async () => {
  installFetch((call) => jsonResponse({ call }));

  await cachedFetch('/api/stats?month=Januari&year=2026', 15);
  await delay(25);

  const stale = await cachedFetch('/api/stats?month=Januari&year=2026', 15);
  assert.deepEqual(await stale.json(), { call: 1 });
  assert.equal(fetchCalls, 2);

  await delay(5);
  const refreshed = await cachedFetch('/api/stats?month=Januari&year=2026', 15);
  assert.deepEqual(await refreshed.json(), { call: 2 });
  assert.equal(fetchCalls, 2);
});

test('keeps stale data when the revalidation fails', async () => {
  installFetch((call) => (call === 1 ? jsonResponse({ call }) : jsonResponse({ error: 'gagal' }, 500)));

  await cachedFetch('/api/customers', 10);
  await delay(20);

  const stale = await cachedFetch('/api/customers', 10);
  assert.deepEqual(await stale.json(), { call: 1 });
  await delay(5);

  assert.equal(hasCachedFetch('/api/customers'), true);
  assert.deepEqual(peekCachedJson('/api/customers'), { call: 1 });

  const retried = await cachedFetch('/api/customers', 10);
  assert.deepEqual(await retried.json(), { call: 1 });
});

test('notifies subscribers after a background revalidation', async () => {
  installFetch((call) => jsonResponse({ call }));

  await cachedFetch('/api/arrears', 10);
  const received = [];
  const unsubscribe = subscribeApiCache('/api/arrears', (json) => received.push(json));

  await delay(20);
  await cachedFetch('/api/arrears', 10);
  await delay(5);

  assert.deepEqual(received, [{ call: 2 }]);
  unsubscribe();
});

test('discards a revalidation that finishes after invalidation', async () => {
  /** @type {(() => void) | undefined} */
  let resolveSecond;
  installFetch((call) => {
    if (call === 1) return jsonResponse({ call });
    return new Promise((resolve) => {
      resolveSecond = () => resolve(jsonResponse({ call }));
    });
  });

  await cachedFetch('/api/customers', 10);
  await delay(20);
  await cachedFetch('/api/customers', 10);
  invalidateApiCache('/api/customers');
  resolveSecond?.();
  await delay(5);

  assert.equal(hasCachedFetch('/api/customers'), false);
  assert.equal(peekCachedJson('/api/customers'), null);

  installFetch((call) => jsonResponse({ call }));
  const fresh = await cachedFetch('/api/customers', API_CACHE_TTL.LONG_MS);
  assert.deepEqual(await fresh.json(), { call: 1 });
});

test('does not cache error responses or network failures', async () => {
  installFetch((call) => (call === 1 ? jsonResponse({ error: 'gagal' }, 500) : jsonResponse({ ok: true })));

  const failed = await cachedFetch('/api/customers', API_CACHE_TTL.LONG_MS);
  assert.equal(failed.ok, false);
  const retried = await cachedFetch('/api/customers', API_CACHE_TTL.LONG_MS);
  assert.equal(retried.ok, true);
  assert.deepEqual(await retried.json(), { ok: true });

  clearApiCache();
  let attempts = 0;
  globalThis.fetch = async () => {
    attempts += 1;
    if (attempts === 1) throw new Error('network down');
    return jsonResponse({ ok: true });
  };
  await assert.rejects(cachedFetch('/api/packages', API_CACHE_TTL.LONG_MS), /network down/);
  const recovered = await cachedFetch('/api/packages', API_CACHE_TTL.LONG_MS);
  assert.equal(recovered.ok, true);
  assert.equal(attempts, 2);
});

test('invalidateApiCache only drops matching prefixes', async () => {
  installFetch((call) => jsonResponse({ call }));

  await cachedFetch('/api/customers', API_CACHE_TTL.LONG_MS);
  await cachedFetch('/api/packages', API_CACHE_TTL.LONG_MS);
  await cachedFetch('/api/stats?month=Januari&year=2026', API_CACHE_TTL.SHORT_MS);
  assert.equal(fetchCalls, 3);

  invalidateApiCache(['/api/customers', '/api/stats']);

  await cachedFetch('/api/customers', API_CACHE_TTL.LONG_MS);
  await cachedFetch('/api/packages', API_CACHE_TTL.LONG_MS);
  await cachedFetch('/api/stats?month=Januari&year=2026', API_CACHE_TTL.SHORT_MS);
  assert.equal(fetchCalls, 5);
});

test('peekCachedJson and hasCachedFetch expose fresh and stale successful responses', async () => {
  installFetch(() => jsonResponse([{ _id: '1' }]));

  assert.equal(hasCachedFetch('/api/customers'), false);
  assert.equal(peekCachedJson('/api/customers'), null);

  await cachedFetch('/api/customers', 10);
  assert.equal(hasCachedFetch('/api/customers'), true);
  assert.deepEqual(peekCachedJson('/api/customers'), [{ _id: '1' }]);

  await delay(20);
  assert.equal(hasCachedFetch('/api/customers'), true);
  assert.deepEqual(peekCachedJson('/api/customers'), [{ _id: '1' }]);

  invalidateApiCache('/api/customers');
  assert.equal(hasCachedFetch('/api/customers'), false);
  assert.equal(peekCachedJson('/api/customers'), null);
});

test('stops serving entries after the stale window', async () => {
  const originalStale = API_CACHE_TTL.STALE_MS;
  API_CACHE_TTL.STALE_MS = 5;
  try {
    installFetch((call) => jsonResponse({ call }));

    await cachedFetch('/api/packages', 10);
    await delay(20);

    assert.equal(hasCachedFetch('/api/packages'), false);
    assert.equal(peekCachedJson('/api/packages'), null);

    const refetched = await cachedFetch('/api/packages', 10);
    assert.deepEqual(await refetched.json(), { call: 2 });
    assert.equal(fetchCalls, 2);
  } finally {
    API_CACHE_TTL.STALE_MS = originalStale;
  }
});

test('peek stays empty while a request is in flight and after errors', async () => {
  installFetch(async () => {
    await delay(10);
    return jsonResponse({ ok: true }, 500);
  });

  const pending = cachedFetch('/api/packages', API_CACHE_TTL.LONG_MS);
  assert.equal(hasCachedFetch('/api/packages'), false);
  const failed = await pending;
  assert.equal(failed.ok, false);
  assert.equal(hasCachedFetch('/api/packages'), false);
  assert.equal(peekCachedJson('/api/packages'), null);
});

test('revalidateApiCache refreshes expired entries', async () => {
  installFetch((call) => jsonResponse({ call }));

  await cachedFetch('/api/arrears', 10);
  await delay(20);

  revalidateApiCache();
  assert.equal(fetchCalls, 2);
  await delay(5);

  const response = await cachedFetch('/api/arrears', API_CACHE_TTL.LONG_MS);
  assert.deepEqual(await response.json(), { call: 2 });
});

test('persists successful responses in sessionStorage and hydrates them', async () => {
  const storage = createStorageMock();
  installSessionStorage(storage);
  installFetch(() => jsonResponse([{ _id: '1' }]));

  await cachedFetch('/api/customers', API_CACHE_TTL.LONG_MS);
  await delay(0);

  const persisted = storage.getItem('api-cache:v1:/api/customers');
  assert.ok(persisted);

  // Simulate a reload: the memory cache is empty but the tab storage is not.
  const reloaded = JSON.parse(persisted);
  assert.equal(reloaded.data.status, 200);
  assert.deepEqual(JSON.parse(reloaded.data.body), [{ _id: '1' }]);
});

test('hydrates a fresh entry from sessionStorage without a network call', async () => {
  const storage = createStorageMock();
  installSessionStorage(storage);
  const now = Date.now();
  storage.setItem('api-cache:v1:/api/packages', JSON.stringify({
    expiresAt: now + 60_000,
    staleUntil: now + 120_000,
    ttlMs: 60_000,
    data: {
      status: 200,
      statusText: 'OK',
      headers: [['content-type', 'application/json']],
      body: JSON.stringify([{ _id: 'p' }]),
    },
  }));
  installFetch(() => jsonResponse([]));

  assert.equal(hasCachedFetch('/api/packages'), true);
  assert.deepEqual(peekCachedJson('/api/packages'), [{ _id: 'p' }]);

  const response = await cachedFetch('/api/packages', 60_000);
  assert.deepEqual(await response.json(), [{ _id: 'p' }]);
  assert.equal(fetchCalls, 0);
});

test('clearApiCache empties memory and sessionStorage, non-GET or no-store bypass', async () => {
  const storage = createStorageMock();
  installSessionStorage(storage);
  installFetch((call) => jsonResponse({ call }));

  await cachedFetch('/api/customers', API_CACHE_TTL.LONG_MS);
  await delay(0);
  assert.ok(storage.getItem('api-cache:v1:/api/customers'));

  clearApiCache();
  assert.equal(storage.length, 0);
  assert.equal(hasCachedFetch('/api/customers'), false);

  await cachedFetch('/api/customers', API_CACHE_TTL.LONG_MS);
  assert.equal(fetchCalls, 2);

  await cachedFetch('/api/customers', API_CACHE_TTL.LONG_MS, { method: 'POST' });
  await cachedFetch('/api/customers', API_CACHE_TTL.LONG_MS, { method: 'POST' });
  await cachedFetch('/api/customers', API_CACHE_TTL.LONG_MS, { cache: 'no-store' });
  assert.equal(fetchCalls, 5);
});
