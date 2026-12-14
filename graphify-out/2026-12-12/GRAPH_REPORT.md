# Graph Report - tagihan-wifi  (2026-12-12)

## Corpus Check
- 186 files · ~359,718 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 3, .example 1, .css 1)

## Summary
- 1257 nodes · 3789 edges · 78 communities (46 shown, 32 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 7 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `764334a0`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- next
- context/route.ts
- cn
- chat-answer.ts
- responsive-dialog.tsx
- react
- admins/page.tsx
- dependencies
- api-cache.mjs
- completion/route.ts
- arrears/page.tsx
- NavSidebar.tsx
- monthly-recap/page.tsx
- package.json
- use-toast.ts
- breadcrumb.tsx
- utils.ts
- ci.yml
- devDependencies
- [id]/page.tsx
- sheet.tsx
- audit.ts
- compilerOptions
- package-colors.mjs
- form.tsx
- scroll-area.tsx
- components.json
- carousel.tsx
- notes/page.tsx
- command.tsx
- cmdk
- chart.tsx
- date-fns@^3.6.0
- db-migrations.ts
- @next/swc-wasm-nodejs@^15.5.27
- pagination.tsx
- eslint.config.mjs
- app/layout.tsx
- ChatSignal.tsx
- connectDB
- navigation-menu.tsx
- scripts
- middleware.ts
- billings/route.ts
- login-validation.ts
- overrides
- @radix-ui/react-aspect-ratio
- @radix-ui/react-collapsible
- next.config.js
- getOwnerFilter
- mongoose
- input-otp
- @radix-ui/react-alert-dialog
- @radix-ui/react-avatar
- all/page.tsx
- @radix-ui/react-context-menu
- @radix-ui/react-select
- sheet.tsx
- react-resizable-panels
- @radix-ui/react-slot
- react-day-picker
- @types/node@20.6.2
- vaul@^0.9.9
- postcss.config.js
- PageSkeleton
- opencode.json
- react-dom
- tailwind-merge
- @radix-ui/react-checkbox
- @radix-ui/react-dropdown-menu
- @types/react-dom@18.2.7
- @radix-ui/react-menubar
- @radix-ui/react-progress
- @radix-ui/react-separator
- @radix-ui/react-toast
- @radix-ui/react-tooltip
- recharts

## God Nodes (most connected - your core abstractions)
1. `cn()` - 227 edges
2. `connectDB()` - 79 edges
3. `react` - 76 edges
4. `logError()` - 63 edges
5. `ChatClient()` - 59 edges
6. `getDataOwnerScope()` - 55 edges
7. `next` - 54 edges
8. `lucide-react` - 46 edges
9. `requireAuthenticatedUser()` - 41 edges
10. `getCurrentUser()` - 39 edges

## Surprising Connections (you probably didn't know these)
- `GET()` --indirect_call--> `getBillingOutstandingAmount()`  [INFERRED]
  app/api/billings/export/route.ts → lib/billing-amounts.ts
- `GET()` --indirect_call--> `getMonthlyBillingAmounts()`  [INFERRED]
  app/api/stats/route.ts → lib/billing-amounts.ts
- `ResizableHandle()` --calls--> `cn()`  [EXTRACTED]
  components/ui/resizable.tsx → lib/utils.ts
- `ResizablePanelGroup()` --calls--> `cn()`  [EXTRACTED]
  components/ui/resizable.tsx → lib/utils.ts
- `Skeleton()` --calls--> `cn()`  [EXTRACTED]
  components/ui/skeleton.tsx → lib/utils.ts

## Import Cycles
- 2-file cycle: `lib/chat/customer-matching.ts -> lib/chat/replies.ts -> lib/chat/customer-matching.ts`
- 2-file cycle: `lib/chat/replies.ts -> lib/chat/request.ts -> lib/chat/replies.ts`
- 3-file cycle: `lib/chat/learning.ts -> lib/chat/replies.ts -> lib/chat/request.ts -> lib/chat/learning.ts`
- 4-file cycle: `lib/chat/customer-matching.ts -> lib/chat/replies.ts -> lib/chat/request.ts -> lib/chat/learning.ts -> lib/chat/customer-matching.ts`

## Communities (78 total, 32 thin omitted)

### Community 0 - "next"
Cohesion: 0.10
Nodes (36): DELETE(), GET(), PATCH(), POST(), POST(), POST(), GET(), PATCH() (+28 more)

### Community 1 - "context/route.ts"
Cohesion: 0.09
Nodes (44): GET(), getJakartaDayRange(), getJakartaMonthRange(), getJakartaPeriod(), getNewCustomerMonthSelection(), getRequestedPeriod(), normalizeText(), BillingListItem (+36 more)

### Community 2 - "cn"
Cohesion: 0.07
Nodes (48): AccordionContent, AccordionItem, AccordionTrigger, Avatar, AvatarFallback, AvatarImage, ContextMenuCheckboxItem, ContextMenuContent (+40 more)

### Community 3 - "chat-answer.ts"
Cohesion: 0.05
Nodes (111): NO_STORE, POST(), ChatPage(), appendChatWebSources(), attachChatTablePagination(), ChatWebImage, ChatWebSource, getChatWebImages() (+103 more)

### Community 4 - "responsive-dialog.tsx"
Cohesion: 0.08
Nodes (36): actionLabels, AuditEntry, AuditPage(), categoryLabels, changeFieldLabels, formatChangeValue(), formatTime(), formatTimeParts() (+28 more)

### Community 5 - "react"
Cohesion: 0.10
Nodes (41): Billing, CollectionTransaction, CollectorPage(), Customer, DailyCollectionSummary, formatAmountInput(), formatRupiah(), getCurrentJakartaDate() (+33 more)

### Community 6 - "admins/page.tsx"
Cohesion: 0.17
Nodes (19): AdminsPage(), roleLabels, updateRoles(), CekNotaPage(), Customer, formatRupiah(), CurrentUser, ProfilePage() (+11 more)

### Community 7 - "dependencies"
Cohesion: 0.06
Nodes (34): dependencies, bcryptjs@^3.0.3, clsx@^2.1.1, embla-carousel-react@^8.3.0, exceljs@^4.4.0, @hookform/resolvers@^3.9.0, jose@^6.2.14, lucide-react@^0.446.0 (+26 more)

### Community 8 - "api-cache.mjs"
Cohesion: 0.08
Nodes (41): fetchReport(), AddCustomerPage(), FieldErrors, Package, BillingSummary, BillingSummaryResponse, Customer, CustomersPage() (+33 more)

### Community 9 - "completion/route.ts"
Cohesion: 0.06
Nodes (53): NO_STORE, POST(), getPublicSettings(), NO_STORE, PUT(), readJsonBody(), decryptChatAIKey(), encryptChatAIKey() (+45 more)

### Community 10 - "arrears/page.tsx"
Cohesion: 0.11
Nodes (31): ArrearsPage(), formatRupiah(), PeriodList(), sortLabels, SummarySkeleton(), Alert, AlertDescription, AlertTitle (+23 more)

### Community 11 - "NavSidebar.tsx"
Cohesion: 0.12
Nodes (21): NotesList(), metadata, NotFound(), desktopNav, mobileNav, navGroups, NavSidebar(), getScheduledTheme() (+13 more)

### Community 12 - "monthly-recap/page.tsx"
Cohesion: 0.31
Nodes (9): categories, Category, currentMonth(), currentYear(), emptyMonth(), formatRupiah(), MonthlyRecap, MonthlyRecapPage() (+1 more)

### Community 13 - "package.json"
Cohesion: 0.08
Nodes (24): jsonwebtoken@^9.0.3, @radix-ui/react-label@^2.1.0, @radix-ui/react-popover@^1.1.1, @radix-ui/react-radio-group@^1.2.0, @radix-ui/react-scroll-area@^1.1.0, @radix-ui/react-switch@^1.1.0, @radix-ui/react-tabs@^1.1.0, @radix-ui/react-toggle-group@^1.1.0 (+16 more)

### Community 14 - "use-toast.ts"
Cohesion: 0.13
Nodes (25): Toast, ToastAction, ToastActionElement, ToastClose, ToastDescription, ToastProps, ToastTitle, toastVariants (+17 more)

### Community 15 - "breadcrumb.tsx"
Cohesion: 0.25
Nodes (7): Breadcrumb, BreadcrumbEllipsis(), BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator()

### Community 16 - "utils.ts"
Cohesion: 0.08
Nodes (14): HoverCardContent, InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot, Progress, RadioGroup, RadioGroupItem (+6 more)

### Community 17 - "ci.yml"
Cohesion: 0.08
Nodes (23): env, runs-on, steps, concurrency, cancel-in-progress, group, CHAT_AI_ENCRYPTION_KEY, JWT_SECRET (+15 more)

### Community 18 - "devDependencies"
Cohesion: 0.09
Nodes (22): devDependencies, eslint-config-next@^15.5.28, playwright@^1.65.2, postcss@^8.5.30, tailwindcss@^4.3.3, @tailwindcss/postcss@^4.3.3, tw-animate-css@^1.4.0, @types/bcryptjs@^2.4.6 (+14 more)

### Community 19 - "[id]/page.tsx"
Cohesion: 0.12
Nodes (33): archiveDateFormatter, archiveDateTitleFormatter, ArchivedCustomer, ArchivedCustomersPage(), ArchivedListSkeleton(), ArchiveGroup, archiveMonthFormatter, DURATION (+25 more)

### Community 20 - "sheet.tsx"
Cohesion: 0.22
Nodes (10): Badge(), BadgeProps, badgeVariants, ToggleGroup, ToggleGroupContext, ToggleGroupItem, Toggle, toggleVariants (+2 more)

### Community 21 - "audit.ts"
Cohesion: 0.39
Nodes (6): AuditEvent, AuditChanges, AuditEntityType, AuditLogSchema, AuditValue, IAuditLog

### Community 22 - "compilerOptions"
Cohesion: 0.09
Nodes (21): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+13 more)

### Community 23 - "package-colors.mjs"
Cohesion: 0.36
Nodes (7): getPackageColorClasses(), getPackageColorLabel(), getPackageColorTextClass(), isPackageColor(), PACKAGE_COLOR_IDS, PACKAGE_COLOR_OPTIONS, PACKAGE_COLOR_STYLES

### Community 24 - "form.tsx"
Cohesion: 0.23
Nodes (10): FormControl, FormDescription, FormFieldContext, FormFieldContextValue, FormItem, FormItemContext, FormItemContextValue, FormLabel (+2 more)

### Community 26 - "components.json"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 27 - "carousel.tsx"
Cohesion: 0.19
Nodes (13): Carousel, CarouselApi, CarouselContent, CarouselContext, CarouselContextProps, CarouselItem, CarouselNext, CarouselOptions (+5 more)

### Community 28 - "notes/page.tsx"
Cohesion: 0.23
Nodes (10): Filter, Note, NotesPage(), CardForm(), Card, CardContent, CardDescription, CardFooter (+2 more)

### Community 29 - "command.tsx"
Cohesion: 0.12
Nodes (18): Command, CommandDialog(), CommandDialogProps, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList (+10 more)

### Community 31 - "chart.tsx"
Cohesion: 0.27
Nodes (10): ChartConfig, ChartContainer, ChartContext, ChartContextProps, ChartLegendContent, ChartStyle(), ChartTooltipContent, getPayloadConfigFromPayload() (+2 more)

### Community 33 - "db-migrations.ts"
Cohesion: 0.36
Nodes (7): createAppIndexes(), dropLegacyIndex(), ensureAppIndexes(), isIndexNotFoundError(), runMigrations(), LEGACY_DATA_OWNER_ID, main()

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
Cohesion: 0.47
Nodes (5): ChatSignal(), ChatSignalProps, createNetwork(), getSignalColor(), SignalScene

### Community 39 - "connectDB"
Cohesion: 0.15
Nodes (38): entityTypes, GET(), GET(), DELETE(), GET(), POST(), DELETE(), GET() (+30 more)

### Community 40 - "navigation-menu.tsx"
Cohesion: 0.32
Nodes (7): NavigationMenu, NavigationMenuContent, NavigationMenuIndicator, NavigationMenuList, NavigationMenuTrigger, navigationMenuTriggerStyle, NavigationMenuViewport

### Community 41 - "scripts"
Cohesion: 0.25
Nodes (8): scripts, build, dev, lint, migrate, start, test, typecheck

### Community 42 - "middleware.ts"
Cohesion: 0.43
Nodes (5): createSecurityHeaders(), config, hasValidSession(), middleware(), publicPaths

### Community 43 - "billings/route.ts"
Cohesion: 0.11
Nodes (27): ExportColumnKey, exportColumns, GET(), DELETE(), GET(), getBillingAllocationSnapshot(), getBillingAuditSnapshot(), invalidateBillingCaches() (+19 more)

### Community 44 - "login-validation.ts"
Cohesion: 0.40
Nodes (4): LoginInput, loginSchema, zod@^4.6.7, zod

### Community 45 - "overrides"
Cohesion: 0.50
Nodes (4): uuid, overrides, exceljs, postcss

### Community 50 - "getOwnerFilter"
Cohesion: 0.15
Nodes (21): GET(), PackageDetails, POST(), DELETE(), invalidateCustomerCaches(), POST(), PUT(), DELETE() (+13 more)

### Community 51 - "mongoose"
Cohesion: 0.12
Nodes (12): BillingGenerationSchema, IBillingGeneration, ChatMessageRole, ChatMessageSchema, IChatMessage, cachedCustomerModel, CustomerSchema, ICustomer (+4 more)

### Community 55 - "all/page.tsx"
Cohesion: 0.16
Nodes (13): AllCustomersPage(), fetchCustomers(), BillingSummary, Customer, STATUS_BADGES, StatusFilter, toBillingMap(), CustomerCard() (+5 more)

### Community 58 - "sheet.tsx"
Cohesion: 0.28
Nodes (8): SheetContent, SheetContentProps, SheetDescription, SheetFooter(), SheetHeader(), SheetOverlay, SheetTitle, sheetVariants

## Knowledge Gaps
- **32 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `next` to `context/route.ts`, `chat-answer.ts`, `responsive-dialog.tsx`, `react`, `admins/page.tsx`, `dependencies`, `api-cache.mjs`, `completion/route.ts`, `arrears/page.tsx`, `NavSidebar.tsx`, `monthly-recap/page.tsx`, `package.json`, `[id]/page.tsx`, `app/layout.tsx`, `connectDB`, `middleware.ts`, `billings/route.ts`, `getOwnerFilter`, `all/page.tsx`?**
  _High betweenness centrality (0.215) - this node is a cross-community bridge._
- **Should `next` be split into smaller, more focused modules?**
  _Cohesion score 0.10235690235690235 - nodes in this community are weakly interconnected._
- **Why does `cn()` connect `cn` to `responsive-dialog.tsx`, `react`, `admins/page.tsx`, `api-cache.mjs`, `arrears/page.tsx`, `NavSidebar.tsx`, `use-toast.ts`, `breadcrumb.tsx`, `utils.ts`, `[id]/page.tsx`, `sheet.tsx`, `form.tsx`, `scroll-area.tsx`, `carousel.tsx`, `notes/page.tsx`, `command.tsx`, `chart.tsx`, `pagination.tsx`, `navigation-menu.tsx`, `all/page.tsx`, `sheet.tsx`?**
  _High betweenness centrality (0.172) - this node is a cross-community bridge._
- **Should `context/route.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09276018099547512 - nodes in this community are weakly interconnected._
- **Why does `react` connect `admins/page.tsx` to `next`, `context/route.ts`, `cn`, `chat-answer.ts`, `responsive-dialog.tsx`, `react`, `dependencies`, `api-cache.mjs`, `arrears/page.tsx`, `NavSidebar.tsx`, `monthly-recap/page.tsx`, `package.json`, `use-toast.ts`, `breadcrumb.tsx`, `utils.ts`, `[id]/page.tsx`, `sheet.tsx`, `form.tsx`, `scroll-area.tsx`, `carousel.tsx`, `notes/page.tsx`, `command.tsx`, `chart.tsx`, `pagination.tsx`, `ChatSignal.tsx`, `navigation-menu.tsx`, `all/page.tsx`, `sheet.tsx`?**
  _High betweenness centrality (0.126) - this node is a cross-community bridge._
- **Should `cn` be split into smaller, more focused modules?**
  _Cohesion score 0.06666666666666667 - nodes in this community are weakly interconnected._
- **Should `chat-answer.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05388779527559055 - nodes in this community are weakly interconnected._