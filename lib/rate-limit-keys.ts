import { UNKNOWN_CLIENT_IP } from './client-ip.ts';

export const IP_RATE_LIMIT = 30;
export const ACCOUNT_IP_RATE_LIMIT = 5;
export const ACCOUNT_RATE_LIMIT = 10;
export const ACCOUNT_GLOBAL_RATE_LIMIT = 30;

export interface RateLimitRule {
  scope: string;
  limit: number;
  clearOnSuccess?: boolean;
}

export function getRateLimitRules(clientIp: string, username: string): RateLimitRule[] {
  const account = username.trim().toLowerCase();
  const accountRule = { scope: `account:${account}`, limit: ACCOUNT_RATE_LIMIT, clearOnSuccess: true };

  if (clientIp === UNKNOWN_CLIENT_IP) {
    return [accountRule];
  }

  return [
    { scope: `ip:${clientIp}`, limit: IP_RATE_LIMIT },
    { scope: `account-ip:${clientIp}:${account}`, limit: ACCOUNT_IP_RATE_LIMIT, clearOnSuccess: true },
    // Account-wide rule in addition to the IP rules, so rotating IPs does not lift every limit.
    { scope: `account-global:${account}`, limit: ACCOUNT_GLOBAL_RATE_LIMIT, clearOnSuccess: true },
    accountRule,
  ];
}
