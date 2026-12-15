import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { cachedServerQuery, clearServerCache, invalidateServerCache } from './server-cache.mjs';

/** @param {number} ms */
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

beforeEach(() => {
  clearServerCache();
});

test('caches the loader result within the TTL', async () => {
  let calls = 0;
  const load = async () => {
    calls += 1;
    return { calls };
  };

  const first = await cachedServerQuery('owner:customers', ['customers'], 1000, load);
  const second = await cachedServerQuery('owner:customers', ['customers'], 1000, load);

  assert.equal(calls, 1);
  assert.deepEqual(first, second);
});

test('concurrent misses for the same key share one loader call', async () => {
  let calls = 0;
  const load = async () => {
    calls += 1;
    await delay(10);
    return { calls };
  };

  const [first, second] = await Promise.all([
    cachedServerQuery('owner:stats', ['stats'], 1000, load),
    cachedServerQuery('owner:stats', ['stats'], 1000, load),
  ]);

  assert.equal(calls, 1);
  assert.deepEqual(first, second);
});

test('refetches after the TTL expires', async () => {
  let calls = 0;
  const load = async () => {
    calls += 1;
    return calls;
  };

  assert.equal(await cachedServerQuery('owner:arrears', ['arrears'], 10, load), 1);
  await delay(20);
  assert.equal(await cachedServerQuery('owner:arrears', ['arrears'], 10, load), 2);
});

test('invalidateServerCache only drops entries depending on the tag', async () => {
  let customerCalls = 0;
  let packageCalls = 0;
  const loadCustomers = async () => {
    customerCalls += 1;
    return 'customers';
  };
  const loadPackages = async () => {
    packageCalls += 1;
    return 'packages';
  };

  await cachedServerQuery('owner:customers', ['customers'], 1000, loadCustomers);
  await cachedServerQuery('owner:packages', ['packages'], 1000, loadPackages);

  invalidateServerCache('customers');

  await cachedServerQuery('owner:customers', ['customers'], 1000, loadCustomers);
  await cachedServerQuery('owner:packages', ['packages'], 1000, loadPackages);

  assert.equal(customerCalls, 2);
  assert.equal(packageCalls, 1);
});

test('a loader that started before invalidation is not cached', async () => {
  /** @type {(() => void) | undefined} */
  let resolveLoader;
  const slowLoader = () => new Promise((resolve) => {
    resolveLoader = () => resolve('old');
  });

  const pending = cachedServerQuery('owner:billings', ['billings'], 1000, slowLoader);
  invalidateServerCache('billings');
  resolveLoader?.();
  await pending;

  let calls = 0;
  const value = await cachedServerQuery('owner:billings', ['billings'], 1000, async () => {
    calls += 1;
    return 'new';
  });

  assert.equal(calls, 1);
  assert.equal(value, 'new');
});
