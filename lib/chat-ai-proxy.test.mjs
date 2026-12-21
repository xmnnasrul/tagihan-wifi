import assert from 'node:assert/strict';
import test from 'node:test';
import { isPrivateIpAddress } from './chat-ai-proxy.ts';

test('IPv4 embedded in IPv6 is classified by the embedded address', () => {
  assert.equal(isPrivateIpAddress('::ffff:7f00:1'), true); // ::ffff:127.0.0.1
  assert.equal(isPrivateIpAddress('::7f00:1'), true); // ::127.0.0.1
  assert.equal(isPrivateIpAddress('::ffff:a00:1'), true); // ::ffff:10.0.0.1
  assert.equal(isPrivateIpAddress('::ffff:808:808'), false); // ::ffff:8.8.8.8
  assert.equal(isPrivateIpAddress('::1'), true);
  assert.equal(isPrivateIpAddress('::'), true);
  assert.equal(isPrivateIpAddress('2606:4700:4700::1111'), false);
  assert.equal(isPrivateIpAddress('10.0.0.1'), true);
  assert.equal(isPrivateIpAddress('8.8.8.8'), false);
});
