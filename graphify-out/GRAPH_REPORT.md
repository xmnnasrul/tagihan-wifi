# Graph Report - tagihan-wifi  (2026-12-10)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1221 nodes · 3688 edges · 65 communities (46 shown, 19 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 7 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f68951c4`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- connectDB
- context/route.ts
- cn
- ChatClient.tsx
- responsive-dialog.tsx
- react
- admins/page.tsx
- dependencies
- dashboard/page.tsx
- completion/route.ts
- arrears/page.tsx
- [id]/page.tsx
- framer-motion
- package.json
- use-toast.ts
- chat-answer.ts
- utils.ts
- ci.yml
- devDependencies
- archived/page.tsx
- sheet.tsx
- login-rate-limit.ts
- compilerOptions
- replies.ts
- form.tsx
- ChatSettingsDialog.tsx
- components.json
- carousel.tsx
- notes/page.tsx
- command.tsx
- chat-ai-proxy.ts
- chart.tsx
- knowledge.ts
- db-migrations.ts
- loadTablePage
- pagination.tsx
- eslint.config.mjs
- app/layout.tsx
- ChatSignal.tsx
- breadcrumb.tsx
- navigation-menu.tsx
- scripts
- middleware.ts
- input-otp.tsx
- login-validation.ts
- overrides
- @radix-ui/react-aspect-ratio
- @radix-ui/react-collapsible
- next.config.js
- cmdk
- embla-carousel-react
- input-otp
- jose
- @radix-ui/react-alert-dialog
- @radix-ui/react-avatar
- @radix-ui/react-radio-group
- @radix-ui/react-slider
- react-day-picker
- react-resizable-panels
- @supabase/supabase-js@^2.58.0
- tailwind-merge
- @types/node@20.6.2
- vaul@^0.9.9
- postcss.config.js

## God Nodes (most connected - your core abstractions)
1. `cn()` - 227 edges
2. `connectDB()` - 79 edges
3. `react` - 75 edges
4. `logError()` - 63 edges
5. `ChatClient()` - 59 edges
6. `next` - 54 edges
7. `getDataOwnerScope()` - 53 edges
8. `lucide-react` - 46 edges
9. `requireAuthenticatedUser()` - 41 edges
10. `getCurrentUser()` - 39 edges

## Surprising Connections (you probably didn't know these)
- `Admin` --references--> `UserRole`  [EXTRACTED]
  app/(app)/admins/page.tsx → lib/roles.ts
- `CurrentUser` --references--> `UserRole`  [EXTRACTED]
  components/CurrentUserProvider.tsx → lib/roles.ts
- `GET()` --indirect_call--> `getBillingOutstandingAmount()`  [INFERRED]
  app/api/billings/export/route.ts → lib/billing-amounts.ts
- `GET()` --indirect_call--> `getMonthlyBillingAmounts()`  [INFERRED]
  app/api/stats/route.ts → lib/billing-amounts.ts
- `Skeleton()` --calls--> `cn()`  [EXTRACTED]
  components/ui/skeleton.tsx → lib/utils.ts

## Import Cycles
- 2-file cycle: `lib/chat/customer-matching.ts -> lib/chat/replies.ts -> lib/chat/customer-matching.ts`
- 2-file cycle: `lib/chat/replies.ts -> lib/chat/request.ts -> lib/chat/replies.ts`
- 3-file cycle: `lib/chat/learning.ts -> lib/chat/replies.ts -> lib/chat/request.ts -> lib/chat/learning.ts`
- 4-file cycle: `lib/chat/customer-matching.ts -> lib/chat/replies.ts -> lib/chat/request.ts -> lib/chat/learning.ts -> lib/chat/customer-matching.ts`

## Communities (65 total, 19 thin omitted)

### Community 0 - "connectDB"
Cohesion: 0.06
Nodes (102): DELETE(), GET(), PATCH(), POST(), GET(), entityTypes, GET(), POST() (+94 more)

### Community 1 - "context/route.ts"
Cohesion: 0.05
Nodes (76): ExportColumnKey, exportColumns, getBillingAllocationSnapshot(), getBillingAuditSnapshot(), POST(), saveSettlementAllocations(), GET(), getJakartaDayRange() (+68 more)

### Community 2 - "cn"
Cohesion: 0.06
Nodes (48): AccordionContent, AccordionItem, AccordionTrigger, Avatar, AvatarFallback, AvatarImage, ContextMenuCheckboxItem, ContextMenuContent (+40 more)

### Community 3 - "ChatClient.tsx"
Cohesion: 0.10
Nodes (43): ChatPage(), appendChatWebSources(), attachChatTablePagination(), ChatWebImage, ChatWebSource, getChatWebImages(), getChatWebSources(), getResponseError() (+35 more)

### Community 4 - "responsive-dialog.tsx"
Cohesion: 0.08
Nodes (39): actionLabels, AuditEntry, AuditPage(), categoryLabels, changeFieldLabels, formatChangeValue(), formatTime(), formatTimeParts() (+31 more)

### Community 5 - "react"
Cohesion: 0.10
Nodes (33): CekNotaPage(), Customer, formatRupiah(), Billing, CollectionTransaction, CollectorPage(), Customer, DailyCollectionSummary (+25 more)

### Community 6 - "admins/page.tsx"
Cohesion: 0.11
Nodes (29): Admin, AdminsPage(), roleLabels, updateRoles(), CurrentUser, ProfilePage(), LoginPage(), CurrentUser (+21 more)

### Community 7 - "dependencies"
Cohesion: 0.05
Nodes (40): dependencies, bcryptjs@^3.0.3, exceljs@^4.4.0, @hookform/resolvers@^3.9.0, lucide-react@^0.446.0, mongoose@^9.10.2, next@^15.5.27, @next/swc-wasm-nodejs@^15.5.27 (+32 more)

### Community 8 - "dashboard/page.tsx"
Cohesion: 0.12
Nodes (30): fetchReport(), AddCustomerPage(), FieldErrors, Package, AllCustomersPage(), fetchCustomers(), toBillingMap(), BillingSummary (+22 more)

### Community 9 - "completion/route.ts"
Cohesion: 0.12
Nodes (31): NO_STORE, POST(), NO_STORE, POST(), decryptChatAIKey(), encryptChatAIKey(), EncryptedChatAIKey, getEncryptionKey() (+23 more)

### Community 10 - "arrears/page.tsx"
Cohesion: 0.11
Nodes (31): ArrearsPage(), formatRupiah(), PeriodList(), sortLabels, SummarySkeleton(), Alert, AlertDescription, AlertTitle (+23 more)

### Community 11 - "[id]/page.tsx"
Cohesion: 0.17
Nodes (24): Billing, CustomerDetailPage(), Package, PaymentHistory, Loading(), Package, PackagesPage(), PageSkeleton() (+16 more)

### Community 12 - "framer-motion"
Cohesion: 0.10
Nodes (25): AppLayout(), categories, Category, currentMonth(), currentYear(), emptyMonth(), formatRupiah(), MonthlyRecap (+17 more)

### Community 13 - "package.json"
Cohesion: 0.06
Nodes (30): clsx@^2.1.1, date-fns@^3.6.0, jsonwebtoken@^9.0.3, @radix-ui/react-accordion@^1.2.0, @radix-ui/react-context-menu@^2.2.1, @radix-ui/react-dropdown-menu@^2.1.1, @radix-ui/react-hover-card@^1.1.1, @radix-ui/react-tabs@^1.1.0 (+22 more)

### Community 14 - "use-toast.ts"
Cohesion: 0.13
Nodes (25): Toast, ToastAction, ToastActionElement, ToastClose, ToastDescription, ToastProps, ToastTitle, toastVariants (+17 more)

### Community 15 - "chat-answer.ts"
Cohesion: 0.19
Nodes (24): readResponseData(), chooseProvider(), clearChatHistory(), loadModels(), saveSettings(), AI_CONFIG_STORAGE_KEY, CHAT_AI_PROVIDERS, ChatAIConfig (+16 more)

### Community 16 - "utils.ts"
Cohesion: 0.09
Nodes (13): Calendar(), CalendarProps, HoverCardContent, PopoverContent, Progress, RadioGroup, RadioGroupItem, ScrollArea (+5 more)

### Community 17 - "ci.yml"
Cohesion: 0.08
Nodes (23): env, runs-on, steps, concurrency, cancel-in-progress, group, CHAT_AI_ENCRYPTION_KEY, JWT_SECRET (+15 more)

### Community 18 - "devDependencies"
Cohesion: 0.09
Nodes (22): devDependencies, eslint-config-next@^15.5.28, playwright@^1.65.2, postcss@^8.5.30, tailwindcss@^4.3.3, @tailwindcss/postcss@^4.3.3, tw-animate-css@^1.4.0, @types/bcryptjs@^2.4.6 (+14 more)

### Community 19 - "archived/page.tsx"
Cohesion: 0.14
Nodes (18): archiveDateFormatter, archiveDateTitleFormatter, ArchivedCustomer, ArchivedCustomersPage(), ArchivedListSkeleton(), ArchiveGroup, archiveMonthFormatter, DURATION (+10 more)

### Community 20 - "sheet.tsx"
Cohesion: 0.12
Nodes (18): Badge(), BadgeProps, badgeVariants, SheetContent, SheetContentProps, SheetDescription, SheetFooter(), SheetHeader() (+10 more)

### Community 21 - "login-rate-limit.ts"
Cohesion: 0.13
Nodes (17): getClientIp(), IP_HEADERS, normalizeIp(), UNKNOWN_CLIENT_IP, checkLoginRateLimit(), consumeRateLimitKey(), ensureRateLimitIndexes(), getLoginRateLimitKeys() (+9 more)

### Community 22 - "compilerOptions"
Cohesion: 0.09
Nodes (21): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+13 more)

### Community 23 - "replies.ts"
Cohesion: 0.21
Nodes (18): getStructuredChatReply(), customerLookupFillerWords, ChatLearningAction, ChatPendingLearning, getVisibleChatAnswer(), buildGroundedMessages(), formatChatCurrency(), formatChatMarkdownTable() (+10 more)

### Community 24 - "form.tsx"
Cohesion: 0.14
Nodes (16): FormControl, FormDescription, FormFieldContext, FormFieldContextValue, FormItem, FormItemContext, FormItemContextValue, FormLabel (+8 more)

### Community 25 - "ChatSettingsDialog.tsx"
Cohesion: 0.29
Nodes (15): ExportPage(), ChatSettingsDialog(), ChatSettingsDialogProps, createJpegBlob(), ImageSource, ProfileImageEditor(), ProfileImageEditorProps, readBlobAsDataUrl() (+7 more)

### Community 26 - "components.json"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 27 - "carousel.tsx"
Cohesion: 0.19
Nodes (13): Carousel, CarouselApi, CarouselContent, CarouselContext, CarouselContextProps, CarouselItem, CarouselNext, CarouselOptions (+5 more)

### Community 28 - "notes/page.tsx"
Cohesion: 0.21
Nodes (11): Filter, Note, NotesPage(), CardForm(), NotesList(), Card, CardContent, CardDescription (+3 more)

### Community 29 - "command.tsx"
Cohesion: 0.18
Nodes (10): Command, CommandDialog(), CommandDialogProps, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList (+2 more)

### Community 30 - "chat-ai-proxy.ts"
Cohesion: 0.26
Nodes (10): blockedCustomHostnames, dnsCache, isAllowedAddress(), isLoopbackAddress(), isMessages(), isPrivateIpAddress(), isRecord(), isValidChatAIRequestBody() (+2 more)

### Community 31 - "chart.tsx"
Cohesion: 0.27
Nodes (10): ChartConfig, ChartContainer, ChartContext, ChartContextProps, ChartLegendContent, ChartStyle(), ChartTooltipContent, getPayloadConfigFromPayload() (+2 more)

### Community 32 - "knowledge.ts"
Cohesion: 0.29
Nodes (10): chatKnowledgeStopWords, getChatKnowledgeEntries(), getChatKnowledgeEntryIdentity(), getChatKnowledgeEntryKey(), getChatKnowledgeTerms(), getChatPromptFromRequestBody(), MAX_CHAT_KNOWLEDGE_SUMMARY_LENGTH, mergeChatKnowledgeSummary() (+2 more)

### Community 33 - "db-migrations.ts"
Cohesion: 0.36
Nodes (7): createAppIndexes(), dropLegacyIndex(), ensureAppIndexes(), isIndexNotFoundError(), runMigrations(), LEGACY_DATA_OWNER_ID, main()

### Community 34 - "loadTablePage"
Cohesion: 0.36
Nodes (7): loadTablePage(), extractChatResponseContent(), getChatProviderName(), getChatResponseContent(), getStreamingTextDelta(), readChatCompletionStream(), removeChatEmoji()

### Community 35 - "pagination.tsx"
Cohesion: 0.28
Nodes (8): Pagination(), PaginationContent, PaginationEllipsis(), PaginationItem, PaginationLink(), PaginationLinkProps, PaginationNext(), PaginationPrevious()

### Community 36 - "eslint.config.mjs"
Cohesion: 0.22
Nodes (6): baseDirectory, compat, eslint@^9.39.5, @eslint/eslintrc@^3.3.7, eslint, @eslint/eslintrc

### Community 37 - "app/layout.tsx"
Cohesion: 0.32
Nodes (5): inter, metadata, RootLayout(), Toaster(), ToasterProps

### Community 38 - "ChatSignal.tsx"
Cohesion: 0.32
Nodes (7): ChatSignal(), ChatSignalProps, createNetwork(), getSignalColor(), SignalScene, three@^0.187.0, three

### Community 39 - "breadcrumb.tsx"
Cohesion: 0.25
Nodes (7): Breadcrumb, BreadcrumbEllipsis(), BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator()

### Community 40 - "navigation-menu.tsx"
Cohesion: 0.32
Nodes (7): NavigationMenu, NavigationMenuContent, NavigationMenuIndicator, NavigationMenuList, NavigationMenuTrigger, navigationMenuTriggerStyle, NavigationMenuViewport

### Community 41 - "scripts"
Cohesion: 0.25
Nodes (8): scripts, build, dev, lint, migrate, start, test, typecheck

### Community 42 - "middleware.ts"
Cohesion: 0.43
Nodes (5): createSecurityHeaders(), config, hasValidSession(), middleware(), publicPaths

### Community 43 - "input-otp.tsx"
Cohesion: 0.40
Nodes (4): InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot

### Community 44 - "login-validation.ts"
Cohesion: 0.40
Nodes (4): LoginInput, loginSchema, zod@^4.6.7, zod

### Community 45 - "overrides"
Cohesion: 0.50
Nodes (4): uuid, overrides, exceljs, postcss

## Knowledge Gaps
- **19 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `connectDB` to `context/route.ts`, `ChatClient.tsx`, `react`, `admins/page.tsx`, `app/layout.tsx`, `dashboard/page.tsx`, `completion/route.ts`, `arrears/page.tsx`, `[id]/page.tsx`, `framer-motion`, `middleware.ts`, `package.json`, `dependencies`, `archived/page.tsx`, `ChatSettingsDialog.tsx`?**
  _High betweenness centrality (0.240) - this node is a cross-community bridge._
- **Should `connectDB` be split into smaller, more focused modules?**
  _Cohesion score 0.060440613026819925 - nodes in this community are weakly interconnected._
- **Why does `cn()` connect `cn` to `responsive-dialog.tsx`, `react`, `admins/page.tsx`, `dashboard/page.tsx`, `arrears/page.tsx`, `[id]/page.tsx`, `use-toast.ts`, `utils.ts`, `archived/page.tsx`, `sheet.tsx`, `form.tsx`, `ChatSettingsDialog.tsx`, `carousel.tsx`, `notes/page.tsx`, `command.tsx`, `chart.tsx`, `pagination.tsx`, `breadcrumb.tsx`, `navigation-menu.tsx`, `input-otp.tsx`?**
  _High betweenness centrality (0.183) - this node is a cross-community bridge._
- **Should `context/route.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05049088359046283 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `context/route.ts`, `cn`, `ChatClient.tsx`, `responsive-dialog.tsx`, `admins/page.tsx`, `dependencies`, `dashboard/page.tsx`, `arrears/page.tsx`, `[id]/page.tsx`, `framer-motion`, `package.json`, `use-toast.ts`, `utils.ts`, `archived/page.tsx`, `sheet.tsx`, `form.tsx`, `ChatSettingsDialog.tsx`, `carousel.tsx`, `notes/page.tsx`, `command.tsx`, `chart.tsx`, `pagination.tsx`, `ChatSignal.tsx`, `breadcrumb.tsx`, `navigation-menu.tsx`, `input-otp.tsx`?**
  _High betweenness centrality (0.134) - this node is a cross-community bridge._
- **Should `cn` be split into smaller, more focused modules?**
  _Cohesion score 0.06493506493506493 - nodes in this community are weakly interconnected._
- **Should `ChatClient.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.0988235294117647 - nodes in this community are weakly interconnected._