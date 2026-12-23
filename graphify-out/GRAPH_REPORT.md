# Graph Report - tagihan-wifi  (2026-12-23)

## Corpus Check
- 187 files · ~502,429 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 4, .example 1, .cmd 1)

## Summary
- 1950 nodes · 6305 edges · 80 communities (70 shown, 10 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 95 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `06237596`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- getCurrentUser
- package.json
- resumeSession
- archived/page.tsx
- responsive-dialog.tsx
- middleware.ts
- audit.ts
- dependencies
- LedgerPage
- arrears/page.tsx
- mongoose
- tabs/page.tsx
- ChatSettingsDialogProps
- login-validation.ts
- chat-ai-proxy.ts
- react
- notes/route.ts
- ci.yml
- devDependencies
- chat-answer.ts
- NavSidebar.tsx
- context/route.ts
- compilerOptions
- setLiveState
- modern-screenshot.umd.js
- arrears/page.tsx
- components.json
- logError
- el
- initPageChat
- date-picker.tsx
- mongodb.ts
- live-browser.js
- renderDesignVisual
- initGlobalBar
- request.ts
- updatePendingCounter
- billings/route.ts
- connectDB
- providers.ts
- scripts
- chat-answer.ts
- framer-motion
- createLiveBrowserDomHelpers
- overrides
- createLiveBrowserSessionState
- actOnAgentTarget
- next.config.js
- resolveLiveInjectionAnchor
- applyEditing
- arrears/page.tsx
- mountSvelteComponentVariant
- captureElementToBlob
- onAnnotDown
- scheduleAcceptCleanup
- showToast
- login-rate-limit.ts
- db-migrations.ts
- syncEditBadgeHitProxies
- app/layout.tsx
- live-browser-ignores.js
- resolveLiveInjectionAnchor
- scopeCssBlock
- postcss.config.js
- collectFontFaces
- opencode.json
- PageSkeleton
- billing-export.ts
- documentRefSegment
- embla-carousel-react
- jsonwebtoken
- @radix-ui/react-checkbox
- @radix-ui/react-label
- @radix-ui/react-select
- ChatClient
- completion/route.ts
- knowledge.ts
- tailwindcss
- ref_node_url

## God Nodes (most connected - your core abstractions)
1. `cn()` - 105 edges
2. `connectDB()` - 84 edges
3. `logError()` - 67 edges
4. `next` - 59 edges
5. `getDataOwnerScope()` - 57 edges
6. `react` - 54 edges
7. `CustomerDetailPage()` - 52 edges
8. `ChatClient()` - 51 edges
9. `requireAuthenticatedUser()` - 43 edges
10. `getCurrentUser()` - 38 edges

## Surprising Connections (you probably didn't know these)
- `Admin` --references--> `UserRole`  [EXTRACTED]
  app/(app)/admins/page.tsx → lib/roles.ts
- `CurrentUser` --references--> `UserRole`  [EXTRACTED]
  components/CurrentUserProvider.tsx → lib/roles.ts
- `GET()` --indirect_call--> `getBillingOutstandingAmount()`  [INFERRED]
  app/api/billings/export/route.ts → lib/billing-amounts.ts
- `GET()` --indirect_call--> `getMonthlyBillingAmounts()`  [INFERRED]
  app/api/stats/route.ts → lib/billing-amounts.ts
- `AlertTitle` --calls--> `cn()`  [EXTRACTED]
  components/ui/alert.tsx → lib/utils.ts

## Import Cycles
- 2-file cycle: `lib/chat/replies.ts -> lib/chat/request.ts -> lib/chat/replies.ts`
- 2-file cycle: `lib/chat/customer-matching.ts -> lib/chat/replies.ts -> lib/chat/customer-matching.ts`
- 3-file cycle: `lib/chat/learning.ts -> lib/chat/replies.ts -> lib/chat/request.ts -> lib/chat/learning.ts`
- 4-file cycle: `lib/chat/customer-matching.ts -> lib/chat/replies.ts -> lib/chat/request.ts -> lib/chat/learning.ts -> lib/chat/customer-matching.ts`

## Communities (80 total, 10 thin omitted)

### Community 0 - "getCurrentUser"
Cohesion: 0.10
Nodes (33): DELETE(), GET(), PATCH(), POST(), POST(), POST(), GET(), PATCH() (+25 more)

### Community 1 - "package.json"
Cohesion: 0.10
Nodes (20): @aws-sdk/client-s3@^3.1189.0, exceljs@^4.4.0, @next/swc-wasm-nodejs@^15.5.27, @radix-ui/react-alert-dialog@^1.1.1, @radix-ui/react-switch@^1.1.0, @radix-ui/react-tooltip@^1.4.4, @types/react@18.2.22, engines (+12 more)

### Community 2 - "resumeSession"
Cohesion: 0.06
Nodes (84): applyParamDefaults(), applyParamValue(), applyPlaceholderDimensions(), applySavedParamValues(), applySavedSessionMeta(), buildParamsPanel(), checkpointPayload(), clampVariantIndex() (+76 more)

### Community 3 - "archived/page.tsx"
Cohesion: 0.06
Nodes (76): archiveDateFormatter, archiveDateTitleFormatter, ArchivedCustomer, ArchivedCustomersPage(), fetchArchivedNotes(), ArchivedListSkeleton(), ArchivedNote, ArchiveGroup (+68 more)

### Community 4 - "responsive-dialog.tsx"
Cohesion: 0.08
Nodes (44): actionLabels, AuditEntry, AuditPage(), categoryLabels, changeFieldLabels, formatChangeValue(), formatTime(), formatTimeParts() (+36 more)

### Community 5 - "middleware.ts"
Cohesion: 0.27
Nodes (8): createSecurityHeaders(), config, hasValidSession(), middleware(), publicPaths, TAB_PATHS, jose@^6.2.14, jose

### Community 6 - "audit.ts"
Cohesion: 0.27
Nodes (8): entityTypes, GET(), AuditEvent, AuditChanges, AuditEntityType, AuditLogSchema, AuditValue, IAuditLog

### Community 7 - "dependencies"
Cohesion: 0.07
Nodes (28): dependencies, bcryptjs@^3.0.3, class-variance-authority@^0.7.0, clsx@^2.1.1, framer-motion@^14.6.0, lucide-react@^0.446.0, mongoose@^9.10.2, next@^15.5.27 (+20 more)

### Community 8 - "LedgerPage"
Cohesion: 0.15
Nodes (16): categories, Category, currentMonth(), currentYear(), emptyMonth(), MonthlyRecap, MonthlyRecapPage(), Loading() (+8 more)

### Community 9 - "arrears/page.tsx"
Cohesion: 0.13
Nodes (20): ArrearsMonth, arrearsMonthOrder, filterPeriodsThroughMonth(), getArrearsMonthCount(), getArrearsPeriodIndex(), ArrearsBucket, ArrearsBucketKey, ArrearsCustomerInput (+12 more)

### Community 10 - "mongoose"
Cohesion: 0.10
Nodes (15): BillingGenerationSchema, IBillingGeneration, ChatKnowledgeSchema, IChatKnowledge, CollectionVisitSchema, ICollectionVisit, cachedNoteModel, INote (+7 more)

### Community 11 - "tabs/page.tsx"
Cohesion: 0.16
Nodes (17): positionToIndex(), TabPane(), TABS, TabsPage(), Carousel, CarouselApi, CarouselContent, CarouselContext (+9 more)

### Community 13 - "login-validation.ts"
Cohesion: 0.40
Nodes (4): LoginInput, loginSchema, zod@^4.6.7, zod

### Community 14 - "chat-ai-proxy.ts"
Cohesion: 0.13
Nodes (14): blockedCustomHostnames, embeddedIpv4(), isAllowedAddress(), isChatAIProxyBaseURLAllowed(), isLoopbackAddress(), isMessages(), isPrivateIpAddress(), isRecord() (+6 more)

### Community 15 - "react"
Cohesion: 0.07
Nodes (41): Admin, AdminsPage(), roleLabels, updateRoles(), DashboardCustomer, DashboardPage(), fetchCustomers(), fetchStats() (+33 more)

### Community 16 - "notes/route.ts"
Cohesion: 0.32
Nodes (12): CustomerSummary, DELETE(), findOwnedCustomer(), GET(), json(), NO_STORE, NoteRecord, parseCustomerId() (+4 more)

### Community 17 - "ci.yml"
Cohesion: 0.08
Nodes (23): env, runs-on, steps, concurrency, cancel-in-progress, group, CHAT_AI_ENCRYPTION_KEY, JWT_SECRET (+15 more)

### Community 18 - "devDependencies"
Cohesion: 0.12
Nodes (17): devDependencies, eslint-config-next@^15.5.28, playwright@^1.65.2, postcss@^8.5.30, @tailwindcss/postcss@^4.3.3, tw-animate-css@^1.4.0, @types/bcryptjs@^2.4.6, @types/jsonwebtoken@^9.0.10 (+9 more)

### Community 19 - "chat-answer.ts"
Cohesion: 0.28
Nodes (20): getResponseError(), isChatAISettings(), ChatAIModelConfig, ChatSettingsController, useChatSettings(), applyConfig(), chooseProvider(), clearSettings() (+12 more)

### Community 20 - "NavSidebar.tsx"
Cohesion: 0.08
Nodes (30): handleSaveRoles(), handleSubmit(), AppLayoutFrame(), BackToTop(), desktopNav, mobileNav, MobileNavItem(), navGroups (+22 more)

### Community 21 - "context/route.ts"
Cohesion: 0.12
Nodes (33): GET(), getJakartaDayRange(), getJakartaMonthRange(), getJakartaPeriod(), getNewCustomerMonthSelection(), getRequestedPeriod(), normalizeText(), BillingListItem (+25 more)

### Community 22 - "compilerOptions"
Cohesion: 0.09
Nodes (21): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+13 more)

### Community 23 - "setLiveState"
Cohesion: 0.09
Nodes (57): applyLiveBarPreference(), beginNewLiveConfiguration(), cancelEditing(), cancelEditingToPicking(), cancelInsertConfigure(), clearAnnotations(), clearInsertPicking(), connectSSE() (+49 more)

### Community 24 - "modern-screenshot.umd.js"
Cohesion: 0.09
Nodes (53): ae(), be(), bt(), Ce(), Ct(), de(), dt(), _e() (+45 more)

### Community 25 - "arrears/page.tsx"
Cohesion: 0.07
Nodes (47): CekNotaPage(), Customer, Billing, CollectionTransaction, CollectorPage(), handlePaymentSubmit(), Customer, DailyCollectionSummary (+39 more)

### Community 26 - "components.json"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 27 - "logError"
Cohesion: 0.21
Nodes (30): POST(), GET(), ExportColumnKey, exportColumns, GET(), POST(), GET(), PUT() (+22 more)

### Community 28 - "el"
Cohesion: 0.08
Nodes (56): actionLabel(), applyConfigureBarChrome(), bindConfigureCountPillTooltip(), bindConfigureInlineControlHover(), bindConfigureModifierPillHover(), buildConfigureActionControl(), buildConfigureCountControl(), buildConfigureRow() (+48 more)

### Community 29 - "initPageChat"
Cohesion: 0.08
Nodes (50): armPageChatForTyping(), attachSteerFocusDebug(), attachSteerFocusGuard(), buildSteerProcessingDots(), buildSteerQueueHint(), clearSteerAwaitTimer(), clearSteerFocusRecoverTimer(), collapsePageChat() (+42 more)

### Community 30 - "date-picker.tsx"
Cohesion: 0.19
Nodes (12): buildMonth(), DatePicker(), onGridKeyDown(), select(), DatePickerProps, dayLabelFormat, displayFormat, MONTHS (+4 more)

### Community 31 - "mongodb.ts"
Cohesion: 0.13
Nodes (15): PackageDetails, dynamic, getTodayInJakarta(), openPaymentDialog(), DataOwnerScope, ErrorLogEntry, ErrorSink, cachedCustomerModel (+7 more)

### Community 32 - "live-browser.js"
Cohesion: 0.10
Nodes (28): applyGlobalBarLabelState(), applyPlaceholderSizingStyles(), buildPlaceholderResizeHandles(), clampPlaceholderSize(), computeInsertPosition(), copyToClipboard(), createInsertPlaceholder(), cssSafe() (+20 more)

### Community 33 - "renderDesignVisual"
Cohesion: 0.09
Nodes (33): buildCollapsible(), buildColorModels(), buildListHtml(), buildRadiiModels(), buildTypographyModels(), designEmptyMessage(), escapeHtml(), findProseDescription() (+25 more)

### Community 34 - "initGlobalBar"
Cohesion: 0.09
Nodes (36): agentHasWorkInFlight(), agentStatusText(), barPaletteForTheme(), brandMarkSvg(), buildDesignHeader(), designPanelCss(), detectPageTheme(), ensureAgentPollTooltip() (+28 more)

### Community 35 - "request.ts"
Cohesion: 0.22
Nodes (13): chatKnowledgeStopWords, getChatKnowledgeEntries(), getChatKnowledgeEntryIdentity(), getChatKnowledgeEntryKey(), getChatKnowledgeTerms(), getChatPromptFromRequestBody(), MAX_CHAT_KNOWLEDGE_SUMMARY_LENGTH, mergeChatKnowledgeSummary() (+5 more)

### Community 36 - "updatePendingCounter"
Cohesion: 0.17
Nodes (27): clearStoredManualApplyState(), dismissToast(), fetchPendingCount(), handleManualEditActivity(), hidePendingApplyDock(), manualApplyLoadingText(), manualApplyStateKey(), manualEditEventForCurrentPage() (+19 more)

### Community 38 - "billings/route.ts"
Cohesion: 0.13
Nodes (24): GET(), DELETE(), GET(), getBillingAllocationSnapshot(), getBillingAuditSnapshot(), invalidateBillingCaches(), POST(), PUT() (+16 more)

### Community 39 - "connectDB"
Cohesion: 0.17
Nodes (26): DELETE(), GET(), POST(), DELETE(), GET(), NO_STORE, POST(), PUT() (+18 more)

### Community 40 - "providers.ts"
Cohesion: 0.14
Nodes (20): NO_STORE, POST(), CHAT_AI_PROVIDERS, ChatAIProvider, getChatModelIDs(), getChatModelsEndpoint(), getChatRequestHeaders(), getCloudflareWorkersAIBaseURL() (+12 more)

### Community 41 - "scripts"
Cohesion: 0.25
Nodes (8): scripts, build, dev, lint, migrate, start, test, typecheck

### Community 42 - "chat-answer.ts"
Cohesion: 0.13
Nodes (29): CHAT_MONTHS, ChatNewCustomerPeriod, customerLookupFillerWords, getChatBillingFollowUpQuestion(), getChatContextFollowUpQuestion(), isContextReference(), getChatCustomerAddressQualifierTerms(), getChatNewCustomerPeriod() (+21 more)

### Community 43 - "framer-motion"
Cohesion: 0.25
Nodes (9): CustomerCard(), CustomerCardData, CustomerCardProps, getPackageColorLabel(), getPackageColorTextClass(), isPackageColor(), PACKAGE_COLOR_IDS, PACKAGE_COLOR_OPTIONS (+1 more)

### Community 44 - "createLiveBrowserDomHelpers"
Cohesion: 0.16
Nodes (15): createLiveBrowserDomHelpers(), activeElementDeep(), cloneWithoutChrome(), copyTextViaSelection(), cssId(), liveUiRoot(), makeFrozenAnchor(), raiseHitModal() (+7 more)

### Community 45 - "overrides"
Cohesion: 0.29
Nodes (7): archiver, readdir-glob, unzipper, uuid, overrides, exceljs, postcss

### Community 46 - "createLiveBrowserSessionState"
Cohesion: 0.19
Nodes (17): createLiveBrowserSessionState(), clearHandled(), clearScrollY(), clearSession(), isHandled(), loadSession(), markHandled(), nextCheckpointRevision() (+9 more)

### Community 47 - "actOnAgentTarget"
Cohesion: 0.29
Nodes (17): actOnAgentTarget(), agentTargetBusyReason(), agentTargetOverlayGone(), agentTargetTaken(), claimAgentTarget(), claimAndActOnAgentTarget(), declineAgentTargetBusy(), declineAgentTargetUnresolvable() (+9 more)

### Community 49 - "resolveLiveInjectionAnchor"
Cohesion: 0.18
Nodes (12): buildSvelteExpressionTextMap(), buildSveltePropValuesFromLiveElement(), buildSveltePropValuesV2(), cloneWithoutElements(), collectTextNodes(), collectVisibleTexts(), cssEscapeIdent(), escapeRegExp() (+4 more)

### Community 50 - "applyEditing"
Cohesion: 0.06
Nodes (45): addManualContextText(), applyEditing(), buildLocatorForLeaf(), canRestoreManualEditElement(), collectEditableTextRows(), visit(), collectManualContextPieces(), walk() (+37 more)

### Community 51 - "arrears/page.tsx"
Cohesion: 0.06
Nodes (55): handleDelete(), handleRestore(), ArrearsPage(), fetchReport(), handlePaymentSubmit(), PeriodList(), sortLabels, SummarySkeleton() (+47 more)

### Community 52 - "mountSvelteComponentVariant"
Cohesion: 0.19
Nodes (15): commitAcceptedSvelteComponentToDom(), componentModuleCandidates(), cyclingCounterText(), cyclingShownVariant(), describeMountFailure(), detectDevServerBase(), getMountedSvelteComponentAnchor(), importFirstReachable() (+7 more)

### Community 53 - "captureElementToBlob"
Cohesion: 0.12
Nodes (20): averageRgb01(), captureChromeNodes(), captureElementFromRenderedAncestor(), captureElementToBlob(), compileShader(), cssColorToRgb01(), dominantRgb01(), findBackdropAncestor() (+12 more)

### Community 54 - "onAnnotDown"
Cohesion: 0.24
Nodes (15): beginEditPin(), buildAnnotationsForCapture(), buildPinElement(), cancelEditingPin(), finalizeEditingPin(), initAnnotOverlay(), localCoords(), onAnnotDown() (+7 more)

### Community 55 - "scheduleAcceptCleanup"
Cohesion: 0.23
Nodes (14): acceptedDomAlreadyClean(), clearHandledWrapperReloadStamp(), commitAcceptedVariantToDom(), deferredRecoverySuperseded(), ensureAcceptedDomClean(), findAcceptedRuntimeWrappers(), handledWrapperReloadKey(), reloadAfterMissingAcceptedDom() (+6 more)

### Community 56 - "showToast"
Cohesion: 0.07
Nodes (49): abandonForeignSession(), abandonSupersededGo(), abortSvelteComponentInjection(), buildInsertPlaceholderSnapshotFromDom(), buildPickedAnchorSnapshot(), captureAndEmit(), cleanup(), cleanupAcceptedSession() (+41 more)

### Community 57 - "login-rate-limit.ts"
Cohesion: 0.12
Nodes (18): getClientIp(), normalizeIp(), UNKNOWN_CLIENT_IP, checkLoginRateLimit(), consumeRateLimitKey(), ensureRateLimitIndexes(), getLoginRateLimitKeys(), getPasswordChangeRateLimitKeys() (+10 more)

### Community 58 - "db-migrations.ts"
Cohesion: 0.36
Nodes (7): createAppIndexes(), dropLegacyIndex(), ensureAppIndexes(), isIndexNotFoundError(), runMigrations(), LEGACY_DATA_OWNER_ID, main()

### Community 59 - "syncEditBadgeHitProxies"
Cohesion: 0.27
Nodes (10): bindEditBadgeProxy(), editBadgeProxyTargets(), initEditBadge(), initEditBadgeHitProxies(), positionEditBadge(), proxyMouseEvent(), setImportantStyle(), styleEditBadgeProxy() (+2 more)

### Community 60 - "app/layout.tsx"
Cohesion: 0.32
Nodes (5): inter, metadata, RootLayout(), Toaster(), ToasterProps

### Community 61 - "live-browser-ignores.js"
Cohesion: 0.52
Nodes (6): globToRegex(), matchesScope(), normalizeIgnoreRule(), normalizeIgnoreValue(), pageCandidates(), resolveDetectIgnores()

### Community 62 - "resolveLiveInjectionAnchor"
Cohesion: 0.50
Nodes (8): applyOriginalAttrsToSvelteAnchor(), elementMatchesOriginalMarkup(), findLiveElementForOriginalMarkup(), findLiveElementFromAnchorSnapshot(), isUsableInjectionAnchor(), normalizeElementClassName(), parseOriginalMarkupElement(), resolveLiveInjectionAnchor()

### Community 63 - "scopeCssBlock"
Cohesion: 0.33
Nodes (6): findMatchingCssBrace(), prefixCssSelectors(), scopeCssBlock(), shouldScopeNestedCssAtRule(), splitCssSelectorList(), unwrapSvelteGlobalSelector()

### Community 65 - "collectFontFaces"
Cohesion: 0.40
Nodes (5): absolutizeUrls(), bufferToBase64(), collectFontCssText(), collectFontFaces(), inlineFontUrls()

### Community 67 - "PageSkeleton"
Cohesion: 0.48
Nodes (4): Loading(), NotesPage(), PageSkeleton(), Skeleton()

### Community 68 - "billing-export.ts"
Cohesion: 0.47
Nodes (5): formatMonths(), formatTxtBillingExport(), getPeriodIndex(), TxtBilling, IBilling

### Community 69 - "documentRefSegment"
Cohesion: 0.40
Nodes (6): documentRefClassSuffix(), documentRefIdSuffix(), documentRefSegment(), elementMatchesManualRefSegment(), indexAmongSameTag(), normalizeDocumentRefToken()

### Community 75 - "ChatClient"
Cohesion: 0.10
Nodes (37): ChatPage(), appendChatWebSources(), attachChatTablePagination(), ChatWebImage, ChatWebSource, getChatWebImages(), getChatWebSources(), isMessage() (+29 more)

### Community 151 - "completion/route.ts"
Cohesion: 0.15
Nodes (25): NO_STORE, POST(), decryptChatAIKey(), encryptChatAIKey(), EncryptedChatAIKey, getEncryptionKey(), getChatCompletionEndpoint(), getChatStreamingEndpoint() (+17 more)

### Community 165 - "knowledge.ts"
Cohesion: 0.27
Nodes (13): getStructuredChatReply(), chatSystemPrompt, formatChatCurrency(), formatChatMarkdownTable(), formatNoteDate(), getChatBillingHistoryReply(), getChatCustomerDataReply(), getChatNoDataReply() (+5 more)

### Community 201 - "tailwindcss"
Cohesion: 0.50
Nodes (3): tailwindcss@^4.3.3, tailwindcss, config

### Community 220 - "ref_node_url"
Cohesion: 0.22
Nodes (6): baseDirectory, compat, eslint@^9.39.5, @eslint/eslintrc@^3.3.7, eslint, @eslint/eslintrc

## Knowledge Gaps
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `getCurrentUser` to `package.json`, `archived/page.tsx`, `middleware.ts`, `audit.ts`, `dependencies`, `LedgerPage`, `tabs/page.tsx`, `react`, `notes/route.ts`, `NavSidebar.tsx`, `context/route.ts`, `arrears/page.tsx`, `logError`, `mongodb.ts`, `billings/route.ts`, `connectDB`, `providers.ts`, `framer-motion`, `arrears/page.tsx`, `app/layout.tsx`, `ChatClient`, `completion/route.ts`?**
  _High betweenness centrality (0.102) - this node is a cross-community bridge._
- **Should `getCurrentUser` be split into smaller, more focused modules?**
  _Cohesion score 0.10202655485674354 - nodes in this community are weakly interconnected._
- **Why does `react` connect `NavSidebar.tsx` to `package.json`, `archived/page.tsx`, `responsive-dialog.tsx`, `dependencies`, `LedgerPage`, `tabs/page.tsx`, `react`, `chat-answer.ts`, `context/route.ts`, `arrears/page.tsx`, `date-picker.tsx`, `framer-motion`, `arrears/page.tsx`, `ChatClient`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.09523809523809523 - nodes in this community are weakly interconnected._
- **Why does `CustomerDetailPage()` connect `archived/page.tsx` to `responsive-dialog.tsx`, `LedgerPage`, `react`, `NavSidebar.tsx`, `context/route.ts`, `arrears/page.tsx`, `date-picker.tsx`, `mongodb.ts`, `arrears/page.tsx`, `PageSkeleton`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **Should `resumeSession` be split into smaller, more focused modules?**
  _Cohesion score 0.05651176133103844 - nodes in this community are weakly interconnected._
- **Should `archived/page.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05519759450171821 - nodes in this community are weakly interconnected._