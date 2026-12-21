import { isIP } from 'node:net';
import { lookup } from 'node:dns/promises';
import type { ChatAIProvider } from '@/lib/chat-answer';

const blockedCustomHostnames = new Set([
  'localhost',
  'metadata.google.internal',
  'host.docker.internal',
]);

export function isPrivateIpAddress(ip: string): boolean {
  const version = isIP(ip);
  if (version === 4) {
    const [first, second] = ip.split('.').map(Number);
    return first === 0
      || first === 10
      || first === 127
      || (first === 100 && second >= 64 && second <= 127)
      || (first === 169 && second === 254)
      || (first === 172 && second >= 16 && second <= 31)
      || (first === 192 && second === 0)
      || (first === 192 && second === 168)
      || (first === 198 && (second === 18 || second === 19))
      || first >= 224;
  }

  if (version === 6) {
    const value = ip.toLowerCase().split('%')[0];
    if (value === '::1' || value === '::') return true;
    // IPv4-mapped (::ffff:a.b.c.d) and IPv4-compatible (::a.b.c.d) forms embed
    // an IPv4 address in the last 32 bits; classify that address instead.
    if (value.startsWith('::ffff:')) return isPrivateIpAddress(embeddedIpv4(value.slice(7)));
    if (value.startsWith('::')) return isPrivateIpAddress(embeddedIpv4(value.slice(2)));
    if (value.startsWith('fc') || value.startsWith('fd')) return true;
    return /^fe[89ab]/u.test(value);
  }

  return false;
}

// The last 32 bits as dotted IPv4. An unparseable value is treated as blocked.
function embeddedIpv4(value: string): string {
  if (isIP(value) === 4) return value;
  const parts = value.split(':');
  if (parts.length !== 2) return '255.255.255.255';
  const high = Number.parseInt(parts[0], 16);
  const low = Number.parseInt(parts[1], 16);
  if (!Number.isInteger(high) || !Number.isInteger(low) || high < 0 || high > 0xffff || low < 0 || low > 0xffff) {
    return '255.255.255.255';
  }
  return `${high >> 8}.${high & 0xff}.${low >> 8}.${low & 0xff}`;
}

function isLoopbackAddress(ip: string): boolean {
  return ip === '127.0.0.1' || ip === '::1';
}

function isAllowedAddress(ip: string): boolean {
  if (isLoopbackAddress(ip)) return process.env.NODE_ENV !== 'production';
  return !isPrivateIpAddress(ip);
}

// The caller must connect to the returned address (requestPinnedUpstream), so the
// checked address and the connected address come from the same resolution.
async function resolvesToAllowedAddress(hostname: string): Promise<{ allowed: boolean; address: string | null }> {
  try {
    const addresses = await lookup(hostname, { all: true, verbatim: true });
    const allowed = addresses.length > 0 && addresses.every((entry) => isAllowedAddress(entry.address));
    return { allowed, address: allowed ? addresses[0].address : null };
  } catch {
    return { allowed: false, address: null };
  }
}

export async function isChatAIProxyBaseURLAllowed(
  provider: ChatAIProvider,
  baseURL: string,
): Promise<boolean> {
  if (provider !== 'custom') return true;

  return (await resolveChatAIProxyTarget(baseURL)) !== null;
}

export async function resolveChatAIProxyTarget(baseURL: string): Promise<{ hostname: string; address: string | null } | null> {
  let url: URL;
  try {
    url = new URL(baseURL);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;

  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/gu, '');
  if (
    blockedCustomHostnames.has(hostname)
    || hostname.endsWith('.localhost')
    || hostname.endsWith('.local')
    || hostname.endsWith('.internal')
    || hostname.endsWith('.home.arpa')
  ) return null;

  if (isIP(hostname)) return isAllowedAddress(hostname) ? { hostname, address: null } : null;
  const resolved = await resolvesToAllowedAddress(hostname);
  return resolved.allowed ? { hostname, address: resolved.address } : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isMessages(value: unknown, roles: readonly string[], maximum: number): boolean {
  if (!Array.isArray(value) || value.length < 1 || value.length > maximum) return false;
  return value.every((message) =>
    isRecord(message)
    && typeof message.role === 'string'
    && roles.includes(message.role)
    && typeof message.content === 'string'
    && message.content.length > 0);
}

export function isValidChatAIRequestBody(
  provider: ChatAIProvider,
  model: string,
  body: unknown,
  streaming: boolean,
): boolean {
  if (!isRecord(body)) return false;

  if (provider === 'gemini') {
    if (!Array.isArray(body.contents) || body.contents.length < 1 || body.contents.length > 9) return false;
    return body.contents.every((content) =>
      isRecord(content)
      && (content.role === 'user' || content.role === 'model')
      && Array.isArray(content.parts)
      && content.parts.length > 0
      && content.parts.every((part) => isRecord(part) && typeof part.text === 'string' && part.text.length > 0));
  }

  if (provider === 'codex') {
    return body.model === model
      && typeof body.instructions === 'string'
      && typeof body.input === 'string'
      && body.input.length > 0
      && typeof body.max_output_tokens === 'number'
      && Number.isInteger(body.max_output_tokens)
      && body.max_output_tokens >= 1
      && body.max_output_tokens <= 2048
      && (body.stream === undefined || body.stream === streaming);
  }

  if (provider === 'anthropic') {
    return body.model === model
      && typeof body.system === 'string'
      && body.temperature === 0
      && typeof body.max_tokens === 'number'
      && Number.isInteger(body.max_tokens)
      && body.max_tokens >= 1
      && body.max_tokens <= 2048
      && (body.stream === undefined || body.stream === streaming)
      && isMessages(body.messages, ['user', 'assistant'], 9)
      && (body.messages as Array<Record<string, unknown>>).at(-1)?.role === 'user';
  }

  return body.model === model
    && body.temperature === 0
    && typeof body.max_tokens === 'number'
    && Number.isInteger(body.max_tokens)
    && body.max_tokens >= 1
    && body.max_tokens <= 2048
    && (body.stream === undefined || body.stream === streaming)
    && isMessages(body.messages, ['system', 'user', 'assistant'], 10)
    && (body.messages as Array<Record<string, unknown>>)[0]?.role === 'system'
    && (body.messages as Array<Record<string, unknown>>).at(-1)?.role === 'user';
}
