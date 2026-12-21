import { isIP } from 'node:net';

export const UNKNOWN_CLIENT_IP = 'unknown';

function normalizeIp(value: string | null): string | null {
  if (!value) return null;

  const candidate = value.trim();
  if (!candidate) return null;
  if (isIP(candidate)) return candidate;

  if (candidate.startsWith('[')) {
    const closingBracket = candidate.indexOf(']');
    if (closingBracket > 0) {
      const inner = candidate.slice(1, closingBracket);
      if (isIP(inner)) return inner;
    }
  }

  const ipv4WithPort = candidate.match(/^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/);
  if (ipv4WithPort && isIP(ipv4WithPort[1])) return ipv4WithPort[1];

  return null;
}

// Only a header that the edge owns and strips from clients can identify the caller.
// Without CLIENT_IP_HEADER every client is "unknown": per-IP limits are off and the
// account-scoped limits still apply.
export function getClientIp(request: Request): string {
  const configuredHeader = process.env.CLIENT_IP_HEADER?.trim().toLowerCase();
  if (!configuredHeader) return UNKNOWN_CLIENT_IP;

  const raw = request.headers.get(configuredHeader);
  const value = configuredHeader === 'x-forwarded-for' && raw
    ? raw.split(',').at(-1) ?? null
    : raw;
  return normalizeIp(value) ?? UNKNOWN_CLIENT_IP;
}
