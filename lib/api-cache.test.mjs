import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { API_CACHE_TTL, cachedFetch, clearApiCache, hasCachedFetch, invalidateApiCache, peekCachedJson } from './api-cache.mjs';

const originalFetch = globalThis.fetch;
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

beforeEach(() => {
  clearApiCache();
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  clearApiCache();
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
    await new Promise((resolve) => setTimeout(resolve, 10));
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

test('refetches after the TTL expires', async () => {
  installFetch((call) => jsonResponse({ call }));

  const first = await cachedFetch('/api/stats?month=Januari&year=2026', 20);
  await new Promise((resolve) => setTimeout(resolve, 30));
  const second = await cachedFetch('/api/stats?month=Januari&year=2026', 20);

  assert.equal(fetchCalls, 2);
  assert.deepEqual(await first.json(), { call: 1 });
  assert.deepEqual(await second.json(), { call: 2 });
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

test('peekCachedJson and hasCachedFetch expose fresh successful responses synchronously', async () => {
  installFetch(() => jsonResponse([{ _id: '1' }]));

  assert.equal(hasCachedFetch('/api/customers'), false);
  assert.equal(peekCachedJson('/api/customers'), null);

  await cachedFetch('/api/customers', API_CACHE_TTL.LONG_MS);

  assert.equal(hasCachedFetch('/api/customers'), true);
  assert.deepEqual(peekCachedJson('/api/customers'), [{ _id: '1' }]);

  invalidateApiCache('/api/customers');
  assert.equal(hasCachedFetch('/api/customers'), false);
  assert.equal(peekCachedJson('/api/customers'), null);
});

test('peek stays empty while a request is in flight, after errors, and after expiry', async () => {
  installFetch(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10));
    return jsonResponse({ ok: true }, 500);
  });

  const pending = cachedFetch('/api/packages', API_CACHE_TTL.LONG_MS);
  assert.equal(hasCachedFetch('/api/packages'), false);
  const failed = await pending;
  assert.equal(failed.ok, false);
  assert.equal(hasCachedFetch('/api/packages'), false);

  installFetch(() => jsonResponse({ ok: true }));
  await cachedFetch('/api/packages', 20);
  assert.equal(hasCachedFetch('/api/packages'), true);
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.equal(hasCachedFetch('/api/packages'), false);
  assert.equal(peekCachedJson('/api/packages'), null);
});

test('clearApiCache empties everything and non-GET or no-store bypass the cache', async () => {
  installFetch((call) => jsonResponse({ call }));

  await cachedFetch('/api/customers', API_CACHE_TTL.LONG_MS);
  clearApiCache();
  await cachedFetch('/api/customers', API_CACHE_TTL.LONG_MS);
  assert.equal(fetchCalls, 2);

  await cachedFetch('/api/customers', API_CACHE_TTL.LONG_MS, { method: 'POST' });
  await cachedFetch('/api/customers', API_CACHE_TTL.LONG_MS, { method: 'POST' });
  await cachedFetch('/api/customers', API_CACHE_TTL.LONG_MS, { cache: 'no-store' });
  assert.equal(fetchCalls, 5);
});
