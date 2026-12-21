import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import { requestPinnedUpstream } from './chat/upstream.ts';

test('pinned lookup connects to the validated address and keeps the Host header', async () => {
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/plain');
    response.end(`host=${request.headers.host}`);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    // pinned.example.test does not resolve: only the pinned lookup can reach the server.
    const response = await requestPinnedUpstream(
      `http://pinned.example.test:${port}/`,
      { method: 'GET', headers: {} },
      '127.0.0.1',
    );
    assert.equal(response.status, 200);
    assert.equal(await response.text(), `host=pinned.example.test:${port}`);
  } finally {
    server.close();
  }
});
