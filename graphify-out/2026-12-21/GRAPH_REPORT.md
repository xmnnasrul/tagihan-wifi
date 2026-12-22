# Graph Report - tagihan-wifi  (2026-12-21)

## Corpus Check
- 174 files · ~361,788 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .example 1)

## Summary
- 1190 nodes · 3827 edges · 54 communities (43 shown, 11 thin omitted)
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
- LedgerPage
- arrears/page.tsx
- mongoose
- tabs/page.tsx
- ChatSettingsDialogProps
- login-validation.ts
- chat-ai-proxy.ts
- CustomerDetailPage
- ThemeProvider.tsx
- ci.yml
- devDependencies
- chat-answer.ts
- react
- context/route.ts
- compilerOptions
- requireAdmin
- react-dom
- collector/page.tsx
- components.json
- getDataOwnerScope
- next
- @radix-ui/react-label
- date-picker.tsx
- logout/route.ts
- framer-motion
- cn
- tailwind-merge
- chat-answer.ts
- @next/swc-wasm-nodejs@^15.5.27
- @types/node@20.6.2
- @radix-ui/react-dropdown-menu
- connectDB
- scripts
- overrides
- next.config.js
- api-cache.mjs
- postcss.config.js
- opencode.json
- ChatClient
- package-colors.mjs
- mongoose
- completion/route.ts
- knowledge.ts
- tailwindcss
- ref_node_url
- PageSkeleton

## God Nodes (most connected - your core abstractions)
1. `cn()` - 102 edges
2. `connectDB()` - 84 edges
3. `logError()` - 67 edges
4. `next` - 58 edges
5. `getDataOwnerScope()` - 57 edges
6. `react` - 53 edges
7. `ChatClient()` - 51 edges
8. `CustomerDetailPage()` - 44 edges
9. `requireAuthenticatedUser()` - 43 edges
10. `getCurrentUser()` - 38 edges

## Surprising Connections (you probably didn't know these)
- `Admin` --references--> `UserRole`  [EXTRACTED]
  app/(app)/admins/page.tsx → lib/roles.ts
- `handleDelete()` --calls--> `invalidateApiCache()`  [EXTRACTED]
  app/(app)/archived/page.tsx → lib/api-cache.mjs
- `handleRestore()` --calls--> `invalidateApiCache()`  [EXTRACTED]
  app/(app)/archived/page.tsx → lib/api-cache.mjs
- `GET()` --indirect_call--> `getBillingOutstandingAmount()`  [INFERRED]
  app/api/billings/export/route.ts → lib/billing-amounts.ts
- `GET()` --indirect_call--> `getMonthlyBillingAmounts()`  [INFERRED]
  app/api/stats/route.ts → lib/billing-amounts.ts

## Import Cycles
- 2-file cycle: `lib/chat/replies.ts -> lib/chat/request.ts -> lib/chat/replies.ts`
- 2-file cycle: `lib/chat/customer-matching.ts -> lib/chat/replies.ts -> lib/chat/customer-matching.ts`
- 3-file cycle: `lib/chat/learning.ts -> lib/chat/replies.ts -> lib/chat/request.ts -> lib/chat/learning.ts`
- 4-file cycle: `lib/chat/customer-matching.ts -> lib/chat/replies.ts -> lib/chat/request.ts -> lib/chat/learning.ts -> lib/chat/customer-matching.ts`

## Communities (54 total, 11 thin omitted)

### Community 0 - "getCurrentUser"
Cohesion: 0.12
Nodes (36): DELETE(), GET(), PATCH(), POST(), POST(), POST(), GET(), PATCH() (+28 more)

### Community 1 - "package.json"
Cohesion: 0.11
Nodes (18): @aws-sdk/client-s3@^3.1189.0, clsx@^2.1.1, @radix-ui/react-select@^2.1.1, @radix-ui/react-slot@^1.1.0, @types/react@18.2.22, @types/react-dom@18.2.7, engines, node (+10 more)

### Community 2 - "NavSidebar.tsx"
Cohesion: 0.13
Nodes (9): desktopNav, mobileNav, MobileNavItem(), navGroups, NavSidebar(), handleLogout(), TooltipContent, @radix-ui/react-tooltip@^1.4.4 (+1 more)

### Community 3 - "archived/page.tsx"
Cohesion: 0.07
Nodes (55): archiveDateFormatter, archiveDateTitleFormatter, ArchivedCustomer, ArchivedCustomersPage(), handleDelete(), handleRestore(), ArchivedListSkeleton(), ArchiveGroup (+47 more)

### Community 4 - "responsive-dialog.tsx"
Cohesion: 0.08
Nodes (38): actionLabels, AuditEntry, AuditPage(), categoryLabels, changeFieldLabels, formatChangeValue(), formatTime(), formatTimeParts() (+30 more)

### Community 5 - "AppLayoutFrame.tsx"
Cohesion: 0.18
Nodes (11): AppLayoutFrame(), BackToTop(), PageTransition(), TABS, isMobileRequestHeaders(), createSecurityHeaders(), config, hasValidSession() (+3 more)

### Community 6 - "audit.ts"
Cohesion: 0.27
Nodes (8): entityTypes, GET(), AuditEvent, AuditChanges, AuditEntityType, AuditLogSchema, AuditValue, IAuditLog

### Community 7 - "dependencies"
Cohesion: 0.08
Nodes (26): dependencies, bcryptjs@^3.0.3, class-variance-authority@^0.7.0, embla-carousel-react@^8.6.0, exceljs@^4.4.0, framer-motion@^14.6.0, jose@^6.2.14, jsonwebtoken@^9.0.3 (+18 more)

### Community 8 - "LedgerPage"
Cohesion: 0.18
Nodes (15): Loading(), LoginPage(), metadata, NotFound(), LedgerPage(), LedgerPageIntro(), LedgerPageIntroProps, LedgerPageProps (+7 more)

### Community 9 - "arrears/page.tsx"
Cohesion: 0.13
Nodes (24): sortLabels, SummarySkeleton(), ArrearsMonth, arrearsMonthOrder, filterPeriodsThroughMonth(), getArrearsMonthCount(), getArrearsPeriodIndex(), ArrearsBucket (+16 more)

### Community 10 - "mongoose"
Cohesion: 0.07
Nodes (24): createAppIndexes(), dropLegacyIndex(), ensureAppIndexes(), isIndexNotFoundError(), runMigrations(), LEGACY_DATA_OWNER_ID, BillingGenerationSchema, IBillingGeneration (+16 more)

### Community 11 - "tabs/page.tsx"
Cohesion: 0.16
Nodes (17): positionToIndex(), TabPane(), TABS, TabsPage(), Carousel, CarouselApi, CarouselContent, CarouselContext (+9 more)

### Community 13 - "login-validation.ts"
Cohesion: 0.40
Nodes (4): LoginInput, loginSchema, zod@^4.6.7, zod

### Community 14 - "chat-ai-proxy.ts"
Cohesion: 0.06
Nodes (33): encryptChatAIKey(), EncryptedChatAIKey, getEncryptionKey(), blockedCustomHostnames, embeddedIpv4(), isAllowedAddress(), isChatAIProxyBaseURLAllowed(), isLoopbackAddress() (+25 more)

### Community 15 - "CustomerDetailPage"
Cohesion: 0.11
Nodes (20): handlePaymentSubmit(), PeriodList(), AddCustomerPage(), handleSubmit(), validate(), CustomerDetailPage(), getAmountValue(), handleAddBilling() (+12 more)

### Community 16 - "ThemeProvider.tsx"
Cohesion: 0.21
Nodes (11): handleSaveRoles(), inter, metadata, RootLayout(), getScheduledTheme(), THEME_PREFERENCE_KEY, ThemeProvider(), ThemeSchedule() (+3 more)

### Community 17 - "ci.yml"
Cohesion: 0.08
Nodes (23): env, runs-on, steps, concurrency, cancel-in-progress, group, CHAT_AI_ENCRYPTION_KEY, JWT_SECRET (+15 more)

### Community 18 - "devDependencies"
Cohesion: 0.12
Nodes (17): devDependencies, eslint-config-next@^15.5.28, playwright@^1.65.2, postcss@^8.5.30, @tailwindcss/postcss@^4.3.3, tw-animate-css@^1.4.0, @types/bcryptjs@^2.4.6, @types/jsonwebtoken@^9.0.10 (+9 more)

### Community 19 - "chat-answer.ts"
Cohesion: 0.30
Nodes (20): getResponseError(), isChatAISettings(), readResponseData(), clearChatHistory(), ChatAIModelConfig, useChatSettings(), applyConfig(), chooseProvider() (+12 more)

### Community 20 - "react"
Cohesion: 0.07
Nodes (42): Admin, AdminsPage(), roleLabels, updateRoles(), ArrearsPage(), FieldErrors, Package, DashboardCustomer (+34 more)

### Community 21 - "context/route.ts"
Cohesion: 0.07
Nodes (56): GET(), getJakartaDayRange(), getJakartaMonthRange(), getJakartaPeriod(), getNewCustomerMonthSelection(), getRequestedPeriod(), normalizeText(), openPaymentDialog() (+48 more)

### Community 22 - "compilerOptions"
Cohesion: 0.09
Nodes (21): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+13 more)

### Community 23 - "requireAdmin"
Cohesion: 0.16
Nodes (17): GET(), dynamic, GET(), dynamic, GET(), getTodayInJakarta(), DELETE(), GET() (+9 more)

### Community 25 - "collector/page.tsx"
Cohesion: 0.07
Nodes (37): Billing, CollectionTransaction, CollectorPage(), handlePaymentSubmit(), Customer, DailyCollectionSummary, getCurrentJakartaDate(), getCurrentJakartaPeriod() (+29 more)

### Community 26 - "components.json"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 27 - "getDataOwnerScope"
Cohesion: 0.11
Nodes (37): GET(), ExportColumnKey, exportColumns, GET(), GET(), GET(), PUT(), DELETE() (+29 more)

### Community 30 - "date-picker.tsx"
Cohesion: 0.18
Nodes (13): buildMonth(), DatePicker(), onGridKeyDown(), select(), DatePickerProps, dayLabelFormat, displayFormat, MONTHS (+5 more)

### Community 31 - "logout/route.ts"
Cohesion: 0.46
Nodes (5): POST(), isSameOriginRequest(), hashSessionToken(), isSessionTokenRevoked(), revokeSessionToken()

### Community 32 - "framer-motion"
Cohesion: 0.27
Nodes (8): categories, Category, currentMonth(), currentYear(), emptyMonth(), MonthlyRecap, MonthlyRecapPage(), MONTHS_SHORT

### Community 33 - "cn"
Cohesion: 0.12
Nodes (22): CekNotaPage(), Customer, Alert, AlertDescription, AlertTitle, alertVariants, Checkbox, DropdownMenuCheckboxItem (+14 more)

### Community 35 - "chat-answer.ts"
Cohesion: 0.12
Nodes (31): ChatSettingsController, chatKnowledgeStopWords, getChatKnowledgeEntries(), getChatKnowledgeEntryIdentity(), getChatKnowledgeEntryKey(), getChatKnowledgeTerms(), getChatPromptFromRequestBody(), MAX_CHAT_KNOWLEDGE_SUMMARY_LENGTH (+23 more)

### Community 39 - "connectDB"
Cohesion: 0.24
Nodes (20): DELETE(), GET(), POST(), DELETE(), GET(), NO_STORE, POST(), PUT() (+12 more)

### Community 41 - "scripts"
Cohesion: 0.25
Nodes (8): scripts, build, dev, lint, migrate, start, test, typecheck

### Community 45 - "overrides"
Cohesion: 0.29
Nodes (7): archiver, readdir-glob, unzipper, uuid, overrides, exceljs, postcss

### Community 51 - "api-cache.mjs"
Cohesion: 0.09
Nodes (33): fetchReport(), BillingSummary, BillingSummaryResponse, Customer, CustomersPage(), fetchCustomers(), STATUS_BADGES, toBillingMap() (+25 more)

### Community 75 - "ChatClient"
Cohesion: 0.12
Nodes (34): ChatPage(), appendChatWebSources(), attachChatTablePagination(), getChatWebImages(), getChatWebSources(), isMessage(), ChatClient(), appendAssistantMessage() (+26 more)

### Community 80 - "package-colors.mjs"
Cohesion: 0.38
Nodes (6): getPackageColorClasses(), getPackageColorLabel(), isPackageColor(), PACKAGE_COLOR_IDS, PACKAGE_COLOR_OPTIONS, PACKAGE_COLOR_STYLES

### Community 82 - "mongoose"
Cohesion: 0.18
Nodes (18): PackageDetails, POST(), DELETE(), getBillingAllocationSnapshot(), getBillingAuditSnapshot(), invalidateBillingCaches(), POST(), PUT() (+10 more)

### Community 151 - "completion/route.ts"
Cohesion: 0.13
Nodes (32): NO_STORE, POST(), NO_STORE, POST(), decryptChatAIKey(), getChatCompletionEndpoint(), getChatModelIDs(), getChatModelsEndpoint() (+24 more)

### Community 165 - "knowledge.ts"
Cohesion: 0.14
Nodes (23): ChatWebImage, ChatWebSource, getStructuredChatReply(), Message, parseMarkdownTableRow(), renderChatMessage(), customerLookupFillerWords, appendChatTablePageMetadata() (+15 more)

### Community 201 - "tailwindcss"
Cohesion: 0.50
Nodes (3): tailwindcss@^4.3.3, tailwindcss, config

### Community 220 - "ref_node_url"
Cohesion: 0.22
Nodes (6): baseDirectory, compat, eslint@^9.39.5, @eslint/eslintrc@^3.3.7, eslint, @eslint/eslintrc

### Community 236 - "PageSkeleton"
Cohesion: 0.60
Nodes (3): Loading(), PageSkeleton(), Skeleton()

## Knowledge Gaps
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `next` to `getCurrentUser`, `package.json`, `NavSidebar.tsx`, `archived/page.tsx`, `AppLayoutFrame.tsx`, `audit.ts`, `dependencies`, `LedgerPage`, `arrears/page.tsx`, `tabs/page.tsx`, `ThemeProvider.tsx`, `react`, `context/route.ts`, `requireAdmin`, `collector/page.tsx`, `getDataOwnerScope`, `logout/route.ts`, `framer-motion`, `connectDB`, `api-cache.mjs`, `mongoose`, `completion/route.ts`, `knowledge.ts`?**
  _High betweenness centrality (0.244) - this node is a cross-community bridge._
- **Should `getCurrentUser` be split into smaller, more focused modules?**
  _Cohesion score 0.12074829931972789 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `getCurrentUser`, `package.json`, `NavSidebar.tsx`, `archived/page.tsx`, `responsive-dialog.tsx`, `AppLayoutFrame.tsx`, `dependencies`, `LedgerPage`, `arrears/page.tsx`, `tabs/page.tsx`, `ThemeProvider.tsx`, `chat-answer.ts`, `context/route.ts`, `collector/page.tsx`, `date-picker.tsx`, `framer-motion`, `cn`, `api-cache.mjs`, `ChatClient`, `knowledge.ts`?**
  _High betweenness centrality (0.076) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `cn()` connect `cn` to `NavSidebar.tsx`, `archived/page.tsx`, `responsive-dialog.tsx`, `LedgerPage`, `tabs/page.tsx`, `CustomerDetailPage`, `react`, `collector/page.tsx`, `date-picker.tsx`, `PageSkeleton`?**
  _High betweenness centrality (0.061) - this node is a cross-community bridge._
- **Should `NavSidebar.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.13071895424836602 - nodes in this community are weakly interconnected._
- **Should `archived/page.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07086247086247087 - nodes in this community are weakly interconnected._