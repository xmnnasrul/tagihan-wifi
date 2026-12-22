# Graph Report - tagihan-wifi  (2026-12-22)

## Corpus Check
- 186 files · ~502,535 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 4, .example 1, .cmd 1)

## Summary
- 1946 nodes · 6289 edges · 76 communities (64 shown, 12 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 95 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `53fb84ae`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- getCurrentUser
- package.json
- resumeSession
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
- requireAdmin
- el
- initPageChat
- date-picker.tsx
- mongodb.ts
- live-browser.js
- renderDesignVisual
- initGlobalBar
- request.ts
- updatePendingCounter
- stats/route.ts
- connectDB
- enableInlineEdit
- scripts
- chat-answer.ts
- framer-motion
- createLiveBrowserDomHelpers
- overrides
- createLiveBrowserSessionState
- actOnAgentTarget
- next.config.js
- resolveLiveInjectionAnchor
- normalizeManualContextText
- api-cache.mjs
- @aws-sdk/client-s3@^3.1189.0
- captureElementToBlob
- onAnnotDown
- scheduleAcceptCleanup
- cleanup
- rate-limit-keys.ts
- db-migrations.ts
- syncEditBadgeHitProxies
- @radix-ui/react-dropdown-menu
- live-browser-ignores.js
- @radix-ui/react-popover
- scopeCssBlock
- postcss.config.js
- collectFontFaces
- opencode.json
- @radix-ui/react-alert-dialog
- react-dom
- @radix-ui/react-switch
- tailwind-merge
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
6. `react` - 53 edges
7. `CustomerDetailPage()` - 52 edges
8. `ChatClient()` - 51 edges
9. `requireAuthenticatedUser()` - 43 edges
10. `getCurrentUser()` - 38 edges

## Surprising Connections (you probably didn't know these)
- `GET()` --indirect_call--> `getBillingOutstandingAmount()`  [INFERRED]
  app/api/billings/export/route.ts → lib/billing-amounts.ts
- `GET()` --indirect_call--> `getMonthlyBillingAmounts()`  [INFERRED]
  app/api/stats/route.ts → lib/billing-amounts.ts
- `AlertTitle` --calls--> `cn()`  [EXTRACTED]
  components/ui/alert.tsx → lib/utils.ts
- `SelectLabel` --calls--> `cn()`  [EXTRACTED]
  components/ui/select.tsx → lib/utils.ts
- `SelectSeparator` --calls--> `cn()`  [EXTRACTED]
  components/ui/select.tsx → lib/utils.ts

## Import Cycles
- 2-file cycle: `lib/chat/replies.ts -> lib/chat/request.ts -> lib/chat/replies.ts`
- 2-file cycle: `lib/chat/customer-matching.ts -> lib/chat/replies.ts -> lib/chat/customer-matching.ts`
- 3-file cycle: `lib/chat/learning.ts -> lib/chat/replies.ts -> lib/chat/request.ts -> lib/chat/learning.ts`
- 4-file cycle: `lib/chat/customer-matching.ts -> lib/chat/replies.ts -> lib/chat/request.ts -> lib/chat/learning.ts -> lib/chat/customer-matching.ts`

## Communities (76 total, 12 thin omitted)

### Community 0 - "getCurrentUser"
Cohesion: 0.09
Nodes (43): DELETE(), GET(), PATCH(), POST(), POST(), POST(), GET(), PATCH() (+35 more)

### Community 1 - "package.json"
Cohesion: 0.11
Nodes (18): clsx@^2.1.1, embla-carousel-react@^8.6.0, exceljs@^4.4.0, @radix-ui/react-select@^2.1.1, @radix-ui/react-slot@^1.1.0, @types/react-dom@18.2.7, engines, node (+10 more)

### Community 2 - "resumeSession"
Cohesion: 0.06
Nodes (83): abortSvelteComponentInjection(), applyParamDefaults(), applyParamValue(), applySavedParamValues(), applySavedSessionMeta(), clearHandled(), clearSession(), closedClipPath() (+75 more)

### Community 3 - "archived/page.tsx"
Cohesion: 0.06
Nodes (66): archiveDateFormatter, archiveDateTitleFormatter, ArchivedCustomer, ArchivedCustomersPage(), fetchArchivedNotes(), ArchivedListSkeleton(), ArchivedNote, ArchiveGroup (+58 more)

### Community 4 - "responsive-dialog.tsx"
Cohesion: 0.08
Nodes (48): actionLabels, AuditEntry, AuditPage(), categoryLabels, changeFieldLabels, formatChangeValue(), formatTime(), formatTimeParts() (+40 more)

### Community 5 - "AppLayoutFrame.tsx"
Cohesion: 0.18
Nodes (11): AppLayoutFrame(), BackToTop(), PageTransition(), TABS, isMobileRequestHeaders(), createSecurityHeaders(), config, hasValidSession() (+3 more)

### Community 6 - "audit.ts"
Cohesion: 0.31
Nodes (7): entityTypes, AuditEvent, AuditChanges, AuditEntityType, AuditLogSchema, AuditValue, IAuditLog

### Community 7 - "dependencies"
Cohesion: 0.07
Nodes (27): dependencies, bcryptjs@^3.0.3, class-variance-authority@^0.7.0, framer-motion@^14.6.0, jose@^6.2.14, jsonwebtoken@^9.0.3, lucide-react@^0.446.0, mongoose@^9.10.2 (+19 more)

### Community 8 - "LedgerPage"
Cohesion: 0.08
Nodes (33): CekNotaPage(), Customer, BillingSummary, BillingSummaryResponse, Customer, CustomersPage(), fetchCustomers(), STATUS_BADGES (+25 more)

### Community 9 - "arrears/page.tsx"
Cohesion: 0.13
Nodes (20): ArrearsMonth, arrearsMonthOrder, filterPeriodsThroughMonth(), getArrearsMonthCount(), getArrearsPeriodIndex(), ArrearsBucket, ArrearsBucketKey, ArrearsCustomerInput (+12 more)

### Community 10 - "mongoose"
Cohesion: 0.07
Nodes (20): BillingGenerationSchema, IBillingGeneration, ChatAISettingsSchema, IChatAISettings, ChatKnowledgeSchema, IChatKnowledge, ChatMessageRole, ChatMessageSchema (+12 more)

### Community 11 - "tabs/page.tsx"
Cohesion: 0.16
Nodes (17): positionToIndex(), TabPane(), TABS, TabsPage(), Carousel, CarouselApi, CarouselContent, CarouselContext (+9 more)

### Community 13 - "login-validation.ts"
Cohesion: 0.40
Nodes (4): LoginInput, loginSchema, zod@^4.6.7, zod

### Community 14 - "chat-ai-proxy.ts"
Cohesion: 0.13
Nodes (11): blockedCustomHostnames, embeddedIpv4(), isAllowedAddress(), isLoopbackAddress(), isMessages(), isPrivateIpAddress(), isRecord(), isValidChatAIRequestBody() (+3 more)

### Community 15 - "react"
Cohesion: 0.07
Nodes (45): AdminsPage(), roleLabels, updateRoles(), CollectorPage(), DashboardCustomer, DashboardPage(), getCurrentStatsPeriod(), getStatsUrl() (+37 more)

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
Cohesion: 0.17
Nodes (30): getResponseError(), isChatAISettings(), ChatAIModelConfig, ChatSettingsController, useChatSettings(), applyConfig(), chooseProvider(), clearSettings() (+22 more)

### Community 20 - "NavSidebar.tsx"
Cohesion: 0.08
Nodes (26): handleSaveRoles(), inter, metadata, RootLayout(), handleSubmit(), desktopNav, mobileNav, MobileNavItem() (+18 more)

### Community 21 - "context/route.ts"
Cohesion: 0.08
Nodes (52): GET(), ExportColumnKey, exportColumns, DELETE(), getBillingAllocationSnapshot(), getBillingAuditSnapshot(), invalidateBillingCaches(), POST() (+44 more)

### Community 22 - "compilerOptions"
Cohesion: 0.09
Nodes (21): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+13 more)

### Community 23 - "setLiveState"
Cohesion: 0.10
Nodes (57): applyLiveBarPreference(), beginNewLiveConfiguration(), buildInsertPlaceholderSnapshotFromDom(), buildPickedAnchorSnapshot(), cancelEditing(), cancelEditingToPicking(), cancelInsertConfigure(), captureAndEmit() (+49 more)

### Community 24 - "modern-screenshot.umd.js"
Cohesion: 0.09
Nodes (53): ae(), be(), bt(), Ce(), Ct(), de(), dt(), _e() (+45 more)

### Community 25 - "arrears/page.tsx"
Cohesion: 0.06
Nodes (53): ArrearsPage(), fetchReport(), handlePaymentSubmit(), PeriodList(), sortLabels, SummarySkeleton(), FieldErrors, Package (+45 more)

### Community 26 - "components.json"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 27 - "requireAdmin"
Cohesion: 0.11
Nodes (32): PackageDetails, POST(), dynamic, dynamic, GET(), getTodayInJakarta(), DELETE(), invalidateCustomerCaches() (+24 more)

### Community 28 - "el"
Cohesion: 0.07
Nodes (57): actionLabel(), applyConfigureBarChrome(), bindConfigureCountPillTooltip(), bindConfigureInlineControlHover(), bindConfigureModifierPillHover(), buildConfigureActionControl(), buildConfigureCountControl(), buildConfigureRow() (+49 more)

### Community 29 - "initPageChat"
Cohesion: 0.08
Nodes (51): armPageChatForTyping(), attachSteerFocusDebug(), attachSteerFocusGuard(), buildSteerProcessingDots(), buildSteerQueueHint(), clearSteerAwaitTimer(), clearSteerFocusRecoverTimer(), collapsePageChat() (+43 more)

### Community 30 - "date-picker.tsx"
Cohesion: 0.16
Nodes (15): CustomerPicker(), CardForm(), buildMonth(), DatePicker(), onGridKeyDown(), select(), DatePickerProps, dayLabelFormat (+7 more)

### Community 31 - "mongodb.ts"
Cohesion: 0.26
Nodes (7): POST(), IRevokedToken, RevokedTokenSchema, isSameOriginRequest(), hashSessionToken(), isSessionTokenRevoked(), revokeSessionToken()

### Community 32 - "live-browser.js"
Cohesion: 0.07
Nodes (37): applyGlobalBarLabelState(), applyPlaceholderSizingStyles(), buildPlaceholderResizeHandles(), checkpointPayload(), clampPlaceholderSize(), clampVariantIndex(), computeInsertPosition(), createInsertPlaceholder() (+29 more)

### Community 33 - "renderDesignVisual"
Cohesion: 0.07
Nodes (40): buildCollapsible(), buildColorModels(), buildDesignHeader(), buildListHtml(), buildRadiiModels(), buildTypographyModels(), cssSafe(), designEmptyMessage() (+32 more)

### Community 34 - "initGlobalBar"
Cohesion: 0.08
Nodes (42): agentHasWorkInFlight(), agentStatusText(), barPaletteForTheme(), brandMarkSvg(), buildParamsPanel(), cursorForInsertAxis(), designPanelCss(), detectPageTheme() (+34 more)

### Community 35 - "request.ts"
Cohesion: 0.28
Nodes (11): chatKnowledgeStopWords, getChatKnowledgeEntries(), getChatKnowledgeEntryIdentity(), getChatKnowledgeEntryKey(), getChatKnowledgeTerms(), getChatPromptFromRequestBody(), MAX_CHAT_KNOWLEDGE_SUMMARY_LENGTH, mergeChatKnowledgeSummary() (+3 more)

### Community 36 - "updatePendingCounter"
Cohesion: 0.09
Nodes (45): applyEditing(), buildLocatorForLeaf(), clearStoredManualApplyState(), copyEditContainerContext(), copyEditLeafContext(), copyToClipboard(), dismissToast(), documentRefForElement() (+37 more)

### Community 38 - "stats/route.ts"
Cohesion: 0.27
Nodes (9): cachedServerQuery(), clearServerCache(), deleteEntry(), entrySize(), evict(), inflight, SERVER_CACHE_TTL, store (+1 more)

### Community 39 - "connectDB"
Cohesion: 0.18
Nodes (35): GET(), GET(), GET(), GET(), DELETE(), GET(), POST(), DELETE() (+27 more)

### Community 40 - "enableInlineEdit"
Cohesion: 0.33
Nodes (6): collectEditableTextRows(), visit(), enableInlineEdit(), onInlineInput(), removalOriginalText(), wrapMixedContentTextNodes()

### Community 41 - "scripts"
Cohesion: 0.25
Nodes (8): scripts, build, dev, lint, migrate, start, test, typecheck

### Community 42 - "chat-answer.ts"
Cohesion: 0.14
Nodes (22): CHAT_MONTHS, ChatNewCustomerPeriod, isContextReference(), getChatCustomerAddressQualifierTerms(), getChatNewCustomerPeriod(), getChatUnpaidMonthThreshold(), matchesChatCustomerAddressQuery(), matchesChatCustomerNameQuery() (+14 more)

### Community 43 - "framer-motion"
Cohesion: 0.23
Nodes (10): CustomerCardData, CustomerCardProps, getPackageColorClasses(), getPackageColorLabel(), getPackageColorTextClass(), isPackageColor(), PACKAGE_COLOR_IDS, PACKAGE_COLOR_OPTIONS (+2 more)

### Community 44 - "createLiveBrowserDomHelpers"
Cohesion: 0.13
Nodes (19): createLiveBrowserDomHelpers(), activeElementDeep(), cloneWithoutChrome(), copyTextViaSelection(), cssId(), liveUiRoot(), makeFrozenAnchor(), own() (+11 more)

### Community 45 - "overrides"
Cohesion: 0.29
Nodes (7): archiver, readdir-glob, unzipper, uuid, overrides, exceljs, postcss

### Community 46 - "createLiveBrowserSessionState"
Cohesion: 0.19
Nodes (17): createLiveBrowserSessionState(), clearHandled(), clearScrollY(), clearSession(), isHandled(), loadSession(), markHandled(), nextCheckpointRevision() (+9 more)

### Community 47 - "actOnAgentTarget"
Cohesion: 0.20
Nodes (21): actOnAgentTarget(), agentTargetBusyReason(), agentTargetOverlayGone(), agentTargetTaken(), claimAgentTarget(), claimAndActOnAgentTarget(), declineAgentTargetBusy(), declineAgentTargetUnresolvable() (+13 more)

### Community 49 - "resolveLiveInjectionAnchor"
Cohesion: 0.16
Nodes (19): buildSvelteExpressionTextMap(), buildSveltePropValuesFromLiveElement(), buildSveltePropValuesV2(), cloneWithoutElements(), collectTextNodes(), collectVisibleTexts(), cssEscapeIdent(), elementMatchesOriginalMarkup() (+11 more)

### Community 50 - "normalizeManualContextText"
Cohesion: 0.13
Nodes (19): addManualContextText(), canRestoreManualEditElement(), collectManualContextPieces(), walk(), contextElementForManualEdit(), cssIdent(), directMixedTextRestoreNodes(), findManualEditRestoreElement() (+11 more)

### Community 51 - "api-cache.mjs"
Cohesion: 0.08
Nodes (32): handleDelete(), handleRestore(), AddCustomerPage(), handleSubmit(), validate(), handleArchiveCustomer(), handleDelete(), handleEditSave() (+24 more)

### Community 53 - "captureElementToBlob"
Cohesion: 0.12
Nodes (20): averageRgb01(), captureChromeNodes(), captureElementFromRenderedAncestor(), captureElementToBlob(), compileShader(), cssColorToRgb01(), dominantRgb01(), findBackdropAncestor() (+12 more)

### Community 54 - "onAnnotDown"
Cohesion: 0.18
Nodes (19): applyPlaceholderDimensions(), beginEditPin(), buildAnnotationsForCapture(), buildPinElement(), cancelEditingPin(), finalizeEditingPin(), initAnnotOverlay(), localCoords() (+11 more)

### Community 55 - "scheduleAcceptCleanup"
Cohesion: 0.23
Nodes (14): acceptedDomAlreadyClean(), clearHandledWrapperReloadStamp(), commitAcceptedVariantToDom(), deferredRecoverySuperseded(), ensureAcceptedDomClean(), findAcceptedRuntimeWrappers(), handledWrapperReloadKey(), reloadAfterMissingAcceptedDom() (+6 more)

### Community 56 - "cleanup"
Cohesion: 0.08
Nodes (38): abandonForeignSession(), abandonSupersededGo(), applyOriginalAttrsToSvelteAnchor(), cleanup(), clearMountErrorCard(), clearScrollY(), commitAcceptedSvelteComponentToDom(), componentModuleCandidates() (+30 more)

### Community 57 - "rate-limit-keys.ts"
Cohesion: 0.22
Nodes (8): getClientIp(), normalizeIp(), UNKNOWN_CLIENT_IP, ACCOUNT_GLOBAL_RATE_LIMIT, ACCOUNT_IP_RATE_LIMIT, ACCOUNT_RATE_LIMIT, IP_RATE_LIMIT, RateLimitRule

### Community 58 - "db-migrations.ts"
Cohesion: 0.36
Nodes (7): createAppIndexes(), dropLegacyIndex(), ensureAppIndexes(), isIndexNotFoundError(), runMigrations(), LEGACY_DATA_OWNER_ID, main()

### Community 59 - "syncEditBadgeHitProxies"
Cohesion: 0.27
Nodes (10): bindEditBadgeProxy(), editBadgeProxyTargets(), initEditBadge(), initEditBadgeHitProxies(), positionEditBadge(), proxyMouseEvent(), setImportantStyle(), styleEditBadgeProxy() (+2 more)

### Community 61 - "live-browser-ignores.js"
Cohesion: 0.52
Nodes (6): globToRegex(), matchesScope(), normalizeIgnoreRule(), normalizeIgnoreValue(), pageCandidates(), resolveDetectIgnores()

### Community 63 - "scopeCssBlock"
Cohesion: 0.33
Nodes (6): findMatchingCssBrace(), prefixCssSelectors(), scopeCssBlock(), shouldScopeNestedCssAtRule(), splitCssSelectorList(), unwrapSvelteGlobalSelector()

### Community 65 - "collectFontFaces"
Cohesion: 0.40
Nodes (5): absolutizeUrls(), bufferToBase64(), collectFontCssText(), collectFontFaces(), inlineFontUrls()

### Community 75 - "ChatClient"
Cohesion: 0.12
Nodes (37): ChatPage(), appendChatWebSources(), attachChatTablePagination(), getChatWebImages(), getChatWebSources(), isMessage(), readResponseData(), ChatClient() (+29 more)

### Community 151 - "completion/route.ts"
Cohesion: 0.11
Nodes (36): NO_STORE, POST(), NO_STORE, POST(), decryptChatAIKey(), encryptChatAIKey(), EncryptedChatAIKey, getEncryptionKey() (+28 more)

### Community 165 - "knowledge.ts"
Cohesion: 0.15
Nodes (22): ChatWebImage, ChatWebSource, getStructuredChatReply(), Message, parseMarkdownTableRow(), renderChatMessage(), customerLookupFillerWords, getVisibleChatAnswer() (+14 more)

### Community 201 - "tailwindcss"
Cohesion: 0.50
Nodes (3): tailwindcss@^4.3.3, tailwindcss, config

### Community 220 - "ref_node_url"
Cohesion: 0.22
Nodes (6): baseDirectory, compat, eslint@^9.39.5, @eslint/eslintrc@^3.3.7, eslint, @eslint/eslintrc

## Knowledge Gaps
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `getCurrentUser` to `package.json`, `archived/page.tsx`, `AppLayoutFrame.tsx`, `audit.ts`, `dependencies`, `LedgerPage`, `tabs/page.tsx`, `react`, `notes/route.ts`, `NavSidebar.tsx`, `context/route.ts`, `arrears/page.tsx`, `requireAdmin`, `mongodb.ts`, `stats/route.ts`, `connectDB`, `framer-motion`, `completion/route.ts`, `knowledge.ts`?**
  _High betweenness centrality (0.115) - this node is a cross-community bridge._
- **Should `getCurrentUser` be split into smaller, more focused modules?**
  _Cohesion score 0.08846153846153847 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `package.json`, `archived/page.tsx`, `responsive-dialog.tsx`, `AppLayoutFrame.tsx`, `dependencies`, `LedgerPage`, `tabs/page.tsx`, `chat-answer.ts`, `NavSidebar.tsx`, `context/route.ts`, `arrears/page.tsx`, `date-picker.tsx`, `framer-motion`, `ChatClient`, `knowledge.ts`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `cn()` connect `responsive-dialog.tsx` to `archived/page.tsx`, `LedgerPage`, `tabs/page.tsx`, `react`, `NavSidebar.tsx`, `arrears/page.tsx`, `date-picker.tsx`, `api-cache.mjs`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **Should `resumeSession` be split into smaller, more focused modules?**
  _Cohesion score 0.06494269761974727 - nodes in this community are weakly interconnected._
- **Should `archived/page.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.056687565308254965 - nodes in this community are weakly interconnected._