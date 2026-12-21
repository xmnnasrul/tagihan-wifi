# Threat model: Tagihan WiFi
<!-- threat-model-format: 1 -->

## System
Next.js 15 (App Router) + TypeScript + MongoDB application for WiFi customer administration: customers, packages, monthly billings, payments/installments, field visits, arrears reports, notes, audit log, admin accounts, and an AI chat assistant ("Rexxaa"). It ships as one web service (`package.json`, `next.config.js`) with MongoDB as the external data store and an external AI provider reached through the server. Two roles exist: `admin` (manages its own account's data, scoped by `ownerId`) and `superadmin` (cross-account access, account and AI configuration) (`README.md`, `lib/roles.ts`). Public registration is disabled; accounts are created by superadmin or the seed endpoint. Tests (`lib/*.test.mjs`), tooling (`scripts/`, `.github/`), and the knowledge graph (`graphify-out/`) do not ship.

## Principals
- P1 Anonymous visitor: an unauthenticated network client. Controls: login credentials, the `x-seed-secret` header, proxy/forwarding headers. Trusted for: nothing; only `/login`, `/api/auth/login`, `/api/auth/logout`, `/api/seed` are reachable (`middleware.ts` `publicPaths`).
- P2 Admin: an authenticated tenant operating its own account data (legacy `collector` accounts are normalized to `admin`). Controls: its own customer/billing/note/package payloads, query parameters, profile image data URLs, chat prompts and request bodies. Trusted for: CRUD on data where `ownerId` equals its own account, reading its own audit entries, and Chat AI only when `chatAccessEnabled` is true.
- P3 Superadmin: the most trusted human operator. Controls: admin accounts and roles, global AI provider settings and API key, and any query parameter. Trusted for: cross-account reads and writes, account lifecycle, and AI configuration.
- P4 External AI/search provider: the remote service configured by superadmin and queried by the server; its responses are rendered into chat. Controls: model output text returned to users. Trusted for: nothing; its output is attacker-influenced text.

## Assets
- A1 Customer and billing records: names, addresses, phone numbers, package prices, payment history of every tenant. Loss is a tenant-privacy breach; corruption breaks billing.
- A2 Admin credentials and sessions: password hashes plus HS256 JWTs in the `token` cookie. Takeover grants that account's data and, for superadmin, everything.
- A3 AI provider API key: stored AES-256-GCM-encrypted in MongoDB. Disclosure lets an attacker spend the owner's AI quota and reach the configured provider.
- A4 Audit trail integrity: the record of who changed billings, customers, and accounts.
- A5 Private chat history and per-account AI memory: retained five days / owner-scoped. Cross-account disclosure leaks customer context sent to the AI.
- A6 Billing correctness: duplicate, deleted, or misallocated payments.

## Wanted
- W1 An admin reads, changes, or deletes another account's customers, billings, notes, chat history, or AI memory. Where: S3, S5. Why: `ownerId` scoping is the only tenant boundary.
- W2 A request reaches a privileged operation (admin management, AI settings, cross-account listing) without a current superadmin session, or keeps working after a role change or `tokenVersion` bump. Where: S1, S2, S5.
- W3 SSRF from the AI proxy: a saved or submitted base URL reaches loopback, private, link-local, or cloud-metadata addresses despite the hostname/IP checks (DNS rebinding, redirects, alternate encodings). Where: S5.
- W4 The AI API key, `JWT_SECRET`, or `CHAT_AI_ENCRYPTION_KEY` appears in a browser response, log line, or error message. Where: S1, S2, S5.
- W5 Chat context or prompt injection makes `/api/chat/context` include rows outside the caller's owner scope, or makes model output expose another tenant's data or the provider key. Where: S5.
- W6 Login brute force beyond the rate limit by spoofing `x-forwarded-for`/`x-real-ip`/`cf-connecting-ip` when no trusted proxy overwrites them. Where: S1.
- W7 `/api/seed` creates or resets the `admin` superadmin account on a deployed instance (missing/different `SEED_SECRET`, or a non-production deployment exposed to the internet). Where: S1.
- W8 Formula injection survives the CSV/XLSX export of attacker-controlled customer names or addresses. Where: S3.

## Not wanted

## Validation
- V1 A finding must show a concrete request (endpoint, parameters, session) or code path from a less-trusted principal to an asset, not merely a missing header or a suspicious-looking line.
- V2 Reproduce against a local instance (`npm run dev`) with seeded data via `POST /api/seed`; existing checks live in `lib/*.test.mjs` and run with `npm test`, plus `npm run lint`, `npm run typecheck`, `npm run build` (`.github/workflows/ci.yml`).
- V3 Ownership findings must use two accounts (admin A, admin B) and show B's data in A's response or a write affecting B's records.
- V4 SSRF findings must show the resolved address or redirect actually reached in production mode (`NODE_ENV=production`), since loopback is allowed in development.
- V5 Secret-exposure findings must show the value in a response, log, or artifact, not just its presence in source.

## Surfaces
### S1 Authentication and bootstrap
- paths: `middleware.ts`, `app/api/auth/login/route.ts`, `app/api/auth/logout/route.ts`, `app/api/seed/route.ts`, `lib/auth.ts`, `lib/session.ts`, `lib/login-rate-limit.ts`, `lib/login-validation.ts`, `lib/client-ip.ts`
- reached by: P1
- input: username/password JSON, `x-seed-secret`, IP/proxy headers
- invariants:
  - I1 Credentials are shape-validated with Zod and checked with `bcrypt.compare` only after the per-IP and per-username rate limit. Enforced: `app/api/auth/login/route.ts` `POST`, `lib/login-rate-limit.ts` `checkLoginRateLimit`.
  - I2 The session cookie is `httpOnly`, `sameSite: 'strict'`, `secure` in production, and signed HS256 with `JWT_SECRET`. Enforced: `app/api/auth/login/route.ts` `POST`, `lib/auth.ts` `signToken`/`verifyToken`.
  - I3 In production, `/api/seed` requires `x-seed-secret` to equal `SEED_SECRET`; once any user exists it also requires an authenticated admin. Enforced: `app/api/seed/route.ts` `POST`.
  - I4 Every non-public path is rejected without a valid signed session. Enforced: `middleware.ts` `middleware`, `lib/session.ts` `requireAuthenticatedUser`.
  - I5 A session is rejected when the account is inactive, its primary role changed, or its `tokenVersion` is stale. Enforced: `lib/session.ts` `requireAuthenticatedUser`.
- sinks: session issuance, superadmin account creation, rate-limit records

### S2 Account and admin management
- paths: `app/api/admins/**`, `app/api/auth/me/**`, `app/api/auth/change-password/**`, `app/(app)/admins/**`
- reached by: P2, P3
- input: target account ids, roles, passwords, usernames, boolean flags, base64 profile images
- invariants:
  - I1 Admin management API and page are superadmin-only. Enforced: `app/api/admins/route.ts` `requireSuperadmin`, `app/(app)/admins/layout.tsx`.
  - I2 Role changes and password resets increment `tokenVersion`, invalidating old sessions. Enforced: `app/api/admins/route.ts` `PATCH`, `lib/session.ts` `requireAuthenticatedUser`.
  - I3 The last active superadmin cannot be demoted, deactivated, or deleted; self-deactivation/deletion is blocked; accounts owning customers or packages cannot be deleted. Enforced: `app/api/admins/route.ts` `PATCH`/`DELETE`.
  - I4 Password changes require the current password and a new one of at least 10 characters, then clear the cookie. Enforced: `app/api/auth/change-password/route.ts` `POST`.
  - I5 Profile images must be JPEG data URLs under the declared size caps and are only read for the current account. Enforced: `app/api/auth/me/route.ts` `PATCH`, `app/api/auth/me/profile-image/original/route.ts` `GET`.
- sinks: password hashes, cookie re-issue, account deletion

### S3 Tenant business data
- paths: `app/api/customers/**`, `app/api/packages/**`, `app/api/billings/**`, `app/api/notes/**`, `app/api/audit/**`, `app/api/arrears/**`, `app/api/stats/**`, `app/api/monthly-recap/**`, `app/api/collection-visits/**`, `app/api/collector/**`
- reached by: P2, P3
- input: JSON bodies, ids, month/year/status/search/format/columns query parameters
- invariants:
  - I1 Reads and writes are filtered by `getOwnerFilter`/`getDataOwnerScope`; the filter is empty only for superadmin. Enforced: `lib/owner-filter.ts` `getOwnerFilter`, `lib/data-ownership.ts` `getDataOwnerScope`, `app/api/customers/route.ts` `GET`.
  - I2 Cross-owner ids return 404 rather than acting on the document. Enforced: `app/api/customers/route.ts` `DELETE`/`PUT`, `app/api/billings/route.ts` `PUT`/`DELETE`.
  - I3 User search text is regex-escaped before building a Mongo regex. Enforced: `lib/regex.ts` `escapeRegex`, `app/api/customers/route.ts` `GET`.
  - I4 Payment amounts are finite, positive, and no greater than total outstanding; settlement writes run in a Mongo transaction. Enforced: `app/api/billings/route.ts` `POST`.
  - I5 Export cells starting with `=`, `+`, `-`, `@` (after whitespace) are prefixed with `'`. Enforced: `app/api/billings/export/route.ts` `safeCell`.
  - I6 Monthly generation is idempotent per owner and period via `BillingGeneration` plus duplicate-key handling. Enforced: `app/api/billings/generate-month/route.ts` `POST`.
  - I7 Server cache keys include the owner id, so cached responses are not shared between accounts. Enforced: `app/api/customers/route.ts` `GET` (`cachedServerQuery` key), `lib/server-cache.mjs`.
  - I8 Admins see only their own audit entries; superadmins see all. Enforced: `app/api/audit/route.ts` `GET`.
- sinks: permanent customer+billing deletion, billing deletion, CSV/XLSX/TXT export

### S4 Pages and UI
- paths: `app/(app)/**`, `app/login/**`, `components/**`, `hooks/**`
- reached by: P1, P2, P3
- input: rendered API data; no direct user input except the login form
- invariants:
  - I1 App pages require an admin session and redirect to `/login` otherwise. Enforced: `app/(app)/layout.tsx` `AppLayout`.
  - I2 User-controlled content is rendered through React text nodes; no `dangerouslySetInnerHTML`/`innerHTML` exists in `app/` or `components/` (verified by content search).
  - I3 Responses carry a nonce-based CSP (`object-src 'none'`, `frame-ancestors 'none'`), HSTS in production, and anti-framing headers. Enforced: `middleware.ts` `middleware`, `lib/security-headers.ts` `createSecurityHeaders`.
- sinks: DOM XSS, clickjacking

### S5 AI chat
- paths: `app/api/chat/**`, `lib/chat/**`, `lib/chat-ai-crypto.ts`, `lib/chat-ai-proxy.ts`, `lib/chat-web-search.mjs`, `lib/models/ChatAISettings.ts`
- reached by: P2, P3, P4
- input: prompt text, provider `requestBody`, `webSearch`/`imageSearch` flags, provider/baseURL/model/API key (superadmin), knowledge text, history messages, `page`/`source` parameters
- invariants:
  - I1 Chat access requires superadmin, or admin with `chatAccessEnabled === true`. Enforced: `lib/session.ts` `getAIChatPageAccess`, `lib/roles.ts` `canAccessAIChat`.
  - I2 The API key is stored AES-256-GCM encrypted, and the encrypted fields are `select: false`. Enforced: `lib/chat-ai-crypto.ts` `encryptChatAIKey`, `lib/models/ChatAISettings.ts`.
  - I3 Only superadmin can change AI settings; GET returns provider/baseURL/model and never the key. Enforced: `app/api/chat/settings/route.ts` `PUT`/`GET`.
  - I4 Custom base URLs must be HTTP(S) and must not resolve to loopback (outside development), private, link-local, or blocked internal hostnames. Enforced: `lib/chat-ai-proxy.ts` `resolveChatAIProxyTarget`/`isChatAIProxyBaseURLAllowed`.
  - I5 Upstream request bodies are allowlisted per provider with bounded message counts and `max_tokens <= 2048`. Enforced: `lib/chat-ai-proxy.ts` `isValidChatAIRequestBody`.
  - I6 Chat history, knowledge/memory, and context are owner-scoped. Enforced: `app/api/chat/history/route.ts` `GET`, `app/api/chat/knowledge/route.ts` `GET`, `app/api/chat/context/route.ts` `GET`.
  - I7 History is capped and filtered by `expiresAt` (five-day retention). Enforced: `app/api/chat/history/route.ts` `HISTORY_RETENTION_MS`.
  - I8 Upstream fetches use `redirect: 'error'`, size caps, and the request body is re-validated against the saved configuration. Enforced: `app/api/chat/completion/route.ts` `POST`, `app/api/chat/models/route.ts` `POST`.
- sinks: outbound server HTTP (SSRF), API-key decryption, customer context sent to a third-party AI provider

## Global invariants
- G1 Middleware only proves a signed session; each API route performs its own role check (`requireAdmin`/`requireSuperadmin`/`getAIChatPageAccess`). Enforced: `middleware.ts` `middleware`, `lib/session.ts` `requireAnyRole`.
- G2 Every tenant collection is filtered by `ownerId` for non-superadmins; superadmin is the only principal with an empty owner filter. Enforced: `lib/owner-filter.ts` `getOwnerFilter`.
- G3 Secrets come only from environment variables (`JWT_SECRET`, `CHAT_AI_ENCRYPTION_KEY`, `SEED_SECRET`, `INITIAL_ADMIN_PASSWORD`, `MONGODB_URI`). Enforced: `.env.example`, `lib/auth.ts` `getJwtSecret`, `lib/chat-ai-crypto.ts` `getEncryptionKey`.
