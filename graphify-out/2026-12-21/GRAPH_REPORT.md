# Graph Report - tagihan-wifi  (2026-12-21)

## Corpus Check
- 174 files · ~361,731 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .example 1)

## Summary
- 1189 nodes · 3823 edges · 57 communities (45 shown, 12 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 17 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `8ad03a2a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- getCurrentUser
- package.json
- NavSidebar.tsx
- archived/page.tsx
- responsive-dialog.tsx
- AppLayoutFrame.tsx
- audit.ts
- dependencies
- stats/route.ts
- arrears/page.tsx
- db-migrations.ts
- tabs/page.tsx
- ChatSettingsDialogProps
- login-validation.ts
- login-rate-limit.ts
- CustomerDetailPage
- ThemeProvider.tsx
- ci.yml
- devDependencies
- chat-answer.ts
- [id]/page.tsx
- context/route.ts
- compilerOptions
- next
- react-dom
- export/page.tsx
- components.json
- getOwnerFilter
- @aws-sdk/client-s3@^3.1189.0
- dashboard/page.tsx
- date-picker.tsx
- logout/route.ts
- framer-motion
- arrears/page.tsx
- api-cache.test.mjs
- parseChatArrearsCustomers
- @next/swc-wasm-nodejs@^15.5.27
- @radix-ui/react-alert-dialog
- @radix-ui/react-dropdown-menu
- connectDB
- @radix-ui/react-select
- scripts
- @radix-ui/react-tooltip
- overrides
- next.config.js
- api-cache.mjs
- postcss.config.js
- opencode.json
- ChatClient
- export/page.tsx
- mongoose
- requireAdmin
- completion/route.ts
- knowledge.ts
- tailwindcss
- ref_node_url
- collector/page.tsx

## God Nodes (most connected - your core abstractions)
1. `cn()` - 102 edges
2. `connectDB()` - 84 edges
3. `logError()` - 67 edges
4. `next` - 58 edges
5. `getDataOwnerScope()` - 57 edges
6. `react` - 53 edges
7. `ChatClient()` - 51 edges
8. `CustomerDetailPage()` - 43 edges
9. `requireAuthenticatedUser()` - 43 edges
10. `getCurrentUser()` - 38 edges

## Surprising Connections (you probably didn't know these)
- `Admin` --references--> `UserRole`  [EXTRACTED]
  app/(app)/admins/page.tsx → lib/roles.ts
- `CurrentUser` --references--> `UserRole`  [EXTRACTED]
  components/CurrentUserProvider.tsx → lib/roles.ts
- `AdminsLayout()` --calls--> `requireSuperadmin()`  [EXTRACTED]
  app/(app)/admins/layout.tsx → lib/session.ts
- `ensureCurrentMonthBillings()` --calls--> `invalidateApiCache()`  [EXTRACTED]
  app/(app)/dashboard/page.tsx → lib/api-cache.mjs
- `GET()` --indirect_call--> `getBillingOutstandingAmount()`  [INFERRED]
  app/api/billings/export/route.ts → lib/billing-amounts.ts

## Import Cycles
- 2-file cycle: `lib/chat/replies.ts -> lib/chat/request.ts -> lib/chat/replies.ts`
- 2-file cycle: `lib/chat/customer-matching.ts -> lib/chat/replies.ts -> lib/chat/customer-matching.ts`
- 3-file cycle: `lib/chat/learning.ts -> lib/chat/replies.ts -> lib/chat/request.ts -> lib/chat/learning.ts`
- 4-file cycle: `lib/chat/customer-matching.ts -> lib/chat/replies.ts -> lib/chat/request.ts -> lib/chat/learning.ts -> lib/chat/customer-matching.ts`

## Communities (57 total, 12 thin omitted)

### Community 0 - "getCurrentUser"
Cohesion: 0.20
Nodes (24): DELETE(), GET(), PATCH(), POST(), POST(), POST(), GET(), PATCH() (+16 more)

### Community 1 - "package.json"
Cohesion: 0.11
Nodes (18): jsonwebtoken@^9.0.3, @radix-ui/react-checkbox@^1.1.1, @radix-ui/react-label@^2.1.0, @radix-ui/react-popover@^1.1.1, @radix-ui/react-switch@^1.1.0, tailwind-merge@^2.5.2, engines, node (+10 more)

### Community 2 - "NavSidebar.tsx"
Cohesion: 0.16
Nodes (6): desktopNav, mobileNav, MobileNavItem(), navGroups, NavSidebar(), PopoverContent

### Community 3 - "archived/page.tsx"
Cohesion: 0.08
Nodes (50): archiveDateFormatter, archiveDateTitleFormatter, ArchivedCustomer, ArchivedCustomersPage(), ArchivedListSkeleton(), ArchiveGroup, archiveMonthFormatter, DURATION (+42 more)

### Community 4 - "responsive-dialog.tsx"
Cohesion: 0.08
Nodes (39): actionLabels, AuditEntry, AuditPage(), categoryLabels, changeFieldLabels, formatChangeValue(), formatTime(), formatTimeParts() (+31 more)

### Community 5 - "AppLayoutFrame.tsx"
Cohesion: 0.17
Nodes (13): AppLayout(), AppLayoutFrame(), BackToTop(), CurrentUserProvider(), PageTransition(), TABS, isMobileRequestHeaders(), createSecurityHeaders() (+5 more)

### Community 6 - "audit.ts"
Cohesion: 0.39
Nodes (6): AuditEvent, AuditChanges, AuditEntityType, AuditLogSchema, AuditValue, IAuditLog

### Community 7 - "dependencies"
Cohesion: 0.08
Nodes (25): dependencies, bcryptjs@^3.0.3, class-variance-authority@^0.7.0, clsx@^2.1.1, embla-carousel-react@^8.6.0, exceljs@^4.4.0, framer-motion@^14.6.0, jose@^6.2.14 (+17 more)

### Community 8 - "stats/route.ts"
Cohesion: 0.22
Nodes (11): PackageDetails, POST(), cachedServerQuery(), clearServerCache(), deleteEntry(), entrySize(), evict(), inflight (+3 more)

### Community 9 - "arrears/page.tsx"
Cohesion: 0.13
Nodes (20): ArrearsMonth, arrearsMonthOrder, filterPeriodsThroughMonth(), getArrearsMonthCount(), getArrearsPeriodIndex(), ArrearsBucket, ArrearsBucketKey, ArrearsCustomerInput (+12 more)

### Community 10 - "db-migrations.ts"
Cohesion: 0.36
Nodes (7): createAppIndexes(), dropLegacyIndex(), ensureAppIndexes(), isIndexNotFoundError(), runMigrations(), LEGACY_DATA_OWNER_ID, main()

### Community 11 - "tabs/page.tsx"
Cohesion: 0.16
Nodes (17): positionToIndex(), TabPane(), TABS, TabsPage(), Carousel, CarouselApi, CarouselContent, CarouselContext (+9 more)

### Community 13 - "login-validation.ts"
Cohesion: 0.40
Nodes (4): LoginInput, loginSchema, zod@^4.6.7, zod

### Community 14 - "login-rate-limit.ts"
Cohesion: 0.13
Nodes (18): getClientIp(), normalizeIp(), UNKNOWN_CLIENT_IP, checkLoginRateLimit(), consumeRateLimitKey(), ensureRateLimitIndexes(), getLoginRateLimitKeys(), getPasswordChangeRateLimitKeys() (+10 more)

### Community 15 - "CustomerDetailPage"
Cohesion: 0.11
Nodes (16): handleDelete(), handleRestore(), CustomerDetailPage(), getAmountValue(), handleAddBilling(), handleArchiveCustomer(), handleBillingRowClick(), handleDelete() (+8 more)

### Community 16 - "ThemeProvider.tsx"
Cohesion: 0.23
Nodes (10): inter, metadata, RootLayout(), getScheduledTheme(), ThemeProvider(), ThemeSchedule(), Toaster(), ToasterProps (+2 more)

### Community 17 - "ci.yml"
Cohesion: 0.08
Nodes (23): env, runs-on, steps, concurrency, cancel-in-progress, group, CHAT_AI_ENCRYPTION_KEY, JWT_SECRET (+15 more)

### Community 18 - "devDependencies"
Cohesion: 0.12
Nodes (17): devDependencies, eslint-config-next@^15.5.28, playwright@^1.65.2, postcss@^8.5.30, @tailwindcss/postcss@^4.3.3, tw-animate-css@^1.4.0, @types/bcryptjs@^2.4.6, @types/jsonwebtoken@^9.0.10 (+9 more)

### Community 19 - "chat-answer.ts"
Cohesion: 0.19
Nodes (29): getResponseError(), isChatAISettings(), ChatAIModelConfig, ChatSettingsController, useChatSettings(), applyConfig(), chooseProvider(), clearSettings() (+21 more)

### Community 20 - "[id]/page.tsx"
Cohesion: 0.08
Nodes (34): Admin, AdminsPage(), roleLabels, updateRoles(), Billing, Package, PaymentHistory, CardForm() (+26 more)

### Community 21 - "context/route.ts"
Cohesion: 0.07
Nodes (58): GET(), getJakartaDayRange(), getJakartaMonthRange(), getJakartaPeriod(), getNewCustomerMonthSelection(), getRequestedPeriod(), normalizeText(), openPaymentDialog() (+50 more)

### Community 22 - "compilerOptions"
Cohesion: 0.09
Nodes (21): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+13 more)

### Community 23 - "next"
Cohesion: 0.09
Nodes (19): entityTypes, dynamic, dynamic, GET(), getTodayInJakarta(), AdminsLayout(), DataOwnerScope, ErrorLogEntry (+11 more)

### Community 25 - "export/page.tsx"
Cohesion: 0.12
Nodes (25): CekNotaPage(), Customer, AllCustomersPage(), fetchCustomers(), BillingSummary, Customer, STATUS_BADGES, StatusFilter (+17 more)

### Community 26 - "components.json"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 27 - "getOwnerFilter"
Cohesion: 0.21
Nodes (14): ExportColumnKey, exportColumns, DELETE(), invalidateCustomerCaches(), POST(), PUT(), BillingFilterParams, buildBillingFilter() (+6 more)

### Community 29 - "dashboard/page.tsx"
Cohesion: 0.16
Nodes (15): DashboardCustomer, DashboardPage(), ensureCurrentMonthBillings(), fetchCustomers(), fetchStats(), getCurrentStatsPeriod(), getStatsUrl(), Stats (+7 more)

### Community 30 - "date-picker.tsx"
Cohesion: 0.19
Nodes (12): buildMonth(), DatePicker(), onGridKeyDown(), select(), DatePickerProps, dayLabelFormat, displayFormat, MONTHS (+4 more)

### Community 31 - "logout/route.ts"
Cohesion: 0.27
Nodes (8): POST(), verifyToken(), IRevokedToken, RevokedTokenSchema, isSameOriginRequest(), hashSessionToken(), isSessionTokenRevoked(), revokeSessionToken()

### Community 32 - "framer-motion"
Cohesion: 0.17
Nodes (14): categories, Category, currentMonth(), currentYear(), emptyMonth(), MonthlyRecap, MonthlyRecapPage(), Loading() (+6 more)

### Community 33 - "arrears/page.tsx"
Cohesion: 0.15
Nodes (17): ArrearsPage(), handlePaymentSubmit(), PeriodList(), sortLabels, SummarySkeleton(), Alert, AlertDescription, alertVariants (+9 more)

### Community 34 - "api-cache.test.mjs"
Cohesion: 0.17
Nodes (5): handleSaveRoles(), handleSubmit(), handleLogout(), clearApiCache(), originalSessionStorageDescriptor

### Community 39 - "connectDB"
Cohesion: 0.18
Nodes (34): GET(), GET(), GET(), GET(), DELETE(), GET(), POST(), DELETE() (+26 more)

### Community 41 - "scripts"
Cohesion: 0.25
Nodes (8): scripts, build, dev, lint, migrate, start, test, typecheck

### Community 45 - "overrides"
Cohesion: 0.29
Nodes (7): archiver, readdir-glob, unzipper, uuid, overrides, exceljs, postcss

### Community 51 - "api-cache.mjs"
Cohesion: 0.11
Nodes (32): fetchReport(), AddCustomerPage(), handleSubmit(), validate(), FieldErrors, Package, BillingSummary, BillingSummaryResponse (+24 more)

### Community 75 - "ChatClient"
Cohesion: 0.12
Nodes (35): ChatPage(), appendChatWebSources(), attachChatTablePagination(), getChatWebImages(), getChatWebSources(), isMessage(), readResponseData(), ChatClient() (+27 more)

### Community 80 - "export/page.tsx"
Cohesion: 0.11
Nodes (28): ExportPage(), Package, PackagesPage(), nextUnusedColor(), openAdd(), ChatSettingsDialog(), createJpegBlob(), ImageSource (+20 more)

### Community 82 - "mongoose"
Cohesion: 0.15
Nodes (16): DELETE(), getBillingAllocationSnapshot(), getBillingAuditSnapshot(), invalidateBillingCaches(), POST(), PUT(), saveSettlementAllocations(), BillingGenerationSchema (+8 more)

### Community 110 - "requireAdmin"
Cohesion: 0.26
Nodes (14): GET(), DELETE(), GET(), parseRemindOn(), parseTags(), PATCH(), POST(), serialize() (+6 more)

### Community 151 - "completion/route.ts"
Cohesion: 0.06
Nodes (53): NO_STORE, POST(), NO_STORE, POST(), decryptChatAIKey(), encryptChatAIKey(), EncryptedChatAIKey, getEncryptionKey() (+45 more)

### Community 165 - "knowledge.ts"
Cohesion: 0.10
Nodes (42): ChatWebImage, ChatWebSource, getStructuredChatReply(), Message, parseMarkdownTableRow(), renderChatMessage(), chatKnowledgeStopWords, getChatKnowledgeEntries() (+34 more)

### Community 201 - "tailwindcss"
Cohesion: 0.50
Nodes (3): tailwindcss@^4.3.3, tailwindcss, config

### Community 220 - "ref_node_url"
Cohesion: 0.22
Nodes (6): baseDirectory, compat, eslint@^9.39.5, @eslint/eslintrc@^3.3.7, eslint, @eslint/eslintrc

### Community 236 - "collector/page.tsx"
Cohesion: 0.13
Nodes (15): Billing, CollectionTransaction, CollectorPage(), handlePaymentSubmit(), Customer, DailyCollectionSummary, getCurrentJakartaDate(), getCurrentJakartaPeriod() (+7 more)

## Knowledge Gaps
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `next` to `getCurrentUser`, `package.json`, `NavSidebar.tsx`, `archived/page.tsx`, `AppLayoutFrame.tsx`, `dependencies`, `stats/route.ts`, `tabs/page.tsx`, `ThemeProvider.tsx`, `[id]/page.tsx`, `context/route.ts`, `export/page.tsx`, `getOwnerFilter`, `dashboard/page.tsx`, `logout/route.ts`, `framer-motion`, `arrears/page.tsx`, `connectDB`, `api-cache.mjs`, `export/page.tsx`, `mongoose`, `requireAdmin`, `completion/route.ts`, `knowledge.ts`, `collector/page.tsx`?**
  _High betweenness centrality (0.210) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `react` connect `[id]/page.tsx` to `package.json`, `NavSidebar.tsx`, `archived/page.tsx`, `responsive-dialog.tsx`, `dependencies`, `tabs/page.tsx`, `ThemeProvider.tsx`, `chat-answer.ts`, `context/route.ts`, `export/page.tsx`, `dashboard/page.tsx`, `date-picker.tsx`, `framer-motion`, `arrears/page.tsx`, `api-cache.mjs`, `ChatClient`, `export/page.tsx`, `knowledge.ts`, `collector/page.tsx`?**
  _High betweenness centrality (0.078) - this node is a cross-community bridge._
- **Should `archived/page.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07743496672716274 - nodes in this community are weakly interconnected._
- **Why does `cn()` connect `export/page.tsx` to `NavSidebar.tsx`, `archived/page.tsx`, `responsive-dialog.tsx`, `tabs/page.tsx`, `[id]/page.tsx`, `date-picker.tsx`, `framer-motion`, `arrears/page.tsx`, `api-cache.mjs`, `export/page.tsx`, `collector/page.tsx`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `responsive-dialog.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07585568917668825 - nodes in this community are weakly interconnected._
- **Should `dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._