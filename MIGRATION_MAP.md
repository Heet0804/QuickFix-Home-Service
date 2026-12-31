# QuickFix Next.js Migration Source Map

## Current Migration Status - 31 December 2026

The Next.js App Router implementation is present across the customer, professional and administrator applications.

| Area | Current source | Implementation status |
|---|---|---|
| Landing | app/landing/, components/landing/ | Implemented |
| Authentication | app/auth/, components/auth/ | Implemented |
| Customer | app/customer/, components/customer/ | Implemented |
| Customer compatibility route | app/index/ | Redirects to /customer |
| Professional dashboard | app/professional/dashboard/, components/worker/ | Implemented |
| Professional profile | app/professional/profile/ | Implemented |
| Administrator | app/admin/, components/admin/ | Implemented |
| Media review | components/admin/admin-media.tsx | Implemented |
| Optional price adjustment | Customer bookings and worker actions | Implemented |
| Job Watch and follow-ups | Admin panel and shared follow-up component | Implemented |
| Warranty | components/qf-warranty.tsx | Implemented |
| Loyalty checkout | components/customer/quotation-flow.tsx | Implemented |
| Loyalty Quick Wallet | components/customer/customer-extras.tsx | Implemented |
| Legal routes | app/privacy/, terms/, refund-policy/, professional-agreement/, contact/, about/ | Frontend implemented |

## Latest Next.js Implementation

| Feature | Current source |
|---|---|
| Pricing V2 and checkout | components/customer/quotation-logic.ts, quotation-flow.tsx |
| Itemized quotes | components/customer/requests-page.tsx |
| Booking lifecycle | components/customer/bookings-page.tsx |
| Customer GPS tracking | components/customer/booking-tracking.tsx |
| Professional GPS and rerouting | components/worker/worker-customer-track.tsx |
| Professional quotation editor | components/worker/dashboard-views.tsx, quote-breakdown.tsx |
| Professional dashboard | components/worker/worker-dashboard.tsx |
| Wallet | components/customer/customer-extras.tsx |
| Admin sections and media | components/admin/admin-panel.tsx, admin-media.tsx |
| CSP enforcement | proxy.ts, lib/security-baseline.json |
| Pricing V2 SQL reconciliation | sql/pricing-v2-reconciliation.sql |
| Regression tests | tests/qa-source.cjs, tests/e2e/ |

Historical Vanilla files are retained as migration references. This Next.js repository builds and deploys independently at https://getquickfix.in.

## Remaining Migration Verification

- Authenticated role and booking parity.
- Responsive and visual parity.
- Fresh disposable installation testing of the reconciled SQL snapshot.
- Next.js production typecheck/build.
- Final deployment verification and release sign-off.

See [Current Release Status](docs/RELEASE_STATUS.md) and [Final Verification](docs/VERIFICATION.md).

## Historical Migration Inventory

The following original source-map entries and migration checkpoints are preserved as development history. Their earlier PARTIAL/PENDING labels describe those historical checkpoints, not present implementation status.


Baseline: e6c6dff136218c5f2a78dda2a93d2a1ad605d4cb

Target: Next.js App Router, React, strict TypeScript.

The following source inventory is a migration checklist.
Runtime and visual parity require separate testing.

## Route mapping

### /landing

- Legacy markup: landing.html
- Legacy controller: js/landing/landing.js
- Purpose: Landing, session restoration, navigation and animations
- React migration: IMPLEMENTED (browser verification pending)
- Scripts: /js/common/constants.js?v=task3-emergency-1, /js/common/supabase.js?v=console-perf-1, /js/common/theme.js?v=theme-browser-scheme-2, /js/common/utils.js?v=road-route-icon-4, /js/landing/landing.js?v=session-logout-1, https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.118.0/dist/umd/supabase.js
- Styles: /css/common/theme.css?v=svg-icons-1, /css/landing/landing.css?v=logo-contrast-1
- Detected tables:
- Detected RPCs:
- Named functions:

### /auth

- Legacy markup: auth.html
- Legacy controller: js/auth/auth.js
- Purpose: Login, registration, recovery and admin MFA
- React migration: IMPLEMENTED (authenticated and visual browser verification pending)
- Scripts: /js/auth/auth.js?v=task3-emergency-1, /js/common/constants.js?v=task3-emergency-1, /js/common/dialog.js, /js/common/supabase.js?v=console-perf-1, /js/common/theme.js?v=theme-browser-scheme-2, /js/common/toast.js, /js/common/utils.js?v=road-route-icon-4, https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.118.0/dist/umd/supabase.js
- Styles: /css/auth/auth.css?v=auth-tap-fix-1, /css/common/theme.css?v=svg-icons-1
- Detected tables: admins, areas, users, worker-documents, worker-photos, workers
- Detected RPCs: record_worker_session_activity
- Named functions: doLogin, doSignup, forgotPassword, frame, handleDocUpload, handlePhotoUpload, hideAllPasswords, hideErr, loadAreas, qfBeginFormMotion, qfCreateOrResumeSignup, qfDoLoginImpl, qfDoSignupImpl, qfExitRecovery, qfFinishFormMotion, qfInitLoginStatusModal, qfInitPasswordVisibility, qfInitRecovery, qfLoginStatus, qfPaintStatus, qfRunAuth, qfSetPasswordVisibility, qfUpdateRecoveryPassword, redirect, setBtn, setDefaultLang, setForm, setRole, showErr, showSignupPanel, toggleEmergencyField, updateAuthText, updateLeftPanel

### /index

- Legacy markup: index.html
- Legacy controller: js/customer/index.js
- Purpose: Guest browsing, quotation, negotiation, booking, payment, rewards
- React migration: PARTIAL - homepage, navigation, session management, booking form, workload validation, location selection, request submission and quotation read model implemented. Quotation actions, checkout, tracking, booking management, account, wallet, offers, passes and payment workflows pending.
- Scripts: /js/common/config.js, /js/common/constants.js?v=task3-emergency-1, /js/common/dialog.js?v=checkout-spacing-1, /js/common/maps.js, /js/common/supabase.js?v=console-perf-1, /js/common/theme.js?v=theme-browser-scheme-2, /js/common/toast.js, /js/common/utils.js?v=road-route-icon-4, /js/customer/index.js?v=quote-price-card-v1, https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.118.0/dist/umd/supabase.js
- Styles: /css/common/theme.css?v=checkout-spacing-1, /css/customer/index.css?v=quote-price-card-v1
- Detected tables: app_settings, areas, booking-photos, bookings, campaigns, disputes, profiles, quote_negotiation_history, quotes, service_catalog, user_passes, users
- Detected RPCs: accept_quote, acknowledge_quickcoins_reward, activate_pass, cancel_booking_by_customer, cancel_request, confirm_quote_booking, consume_pass_visit, counter_quote, create_booking, customer_decline_quote, get_customer_area_worker_distances, get_customer_quote_distances, get_customer_requests, get_customer_worker_profiles, get_customer_worker_stats, get_my_booking_otps, get_preferred_booking_offer, qf_workload_revision, submit_booking_review, verify_arrival_otp_customer, verify_completion_otp_customer
- Named functions: _buildPerks, _buildTrackingMap, _checkActivePassForService, _checkNotifiableTransitions, _clearAreaAvailabilityQuickTimer, _clearPaymentTimers, _confirmCoinsPurchase, _continueAfterPin, _destroyTrackingMap, _drawOrUpdateRoute, _ensureNotifPermission, _formatCampaignHeroPrice, _formatPrice, _getMyQuickCoinsBalance, _getOwnedActiveCampaignIds, _hasFreshWorkerGPS, _initiateBookingInner, _isAreaAvailabilityPending, _loadActiveCampaignForPopup, _loadCustomerLeaflet, _mapCampaignRow, _onPaymentExpired, _onPaymentSuccess, _openPinPicker, _populateRedeemDropdown, _reattachTrackingDom, _removeOfferCardFromGrid, _renderCoinsConfirmUI, _renderEtaPanel, _replayActionSuccessAnimation, _replayReviewFaceAnimation, _resolveCustomerLatLng, _resolveCustomerPin, _rnd, _scheduleAreaAvailabilityQuickRecheck, _showReusePinDialog, _showTrackingLockPlaceholder, _simulatePaymentProvider, _submitServiceRequest, _updateCampaignCountdown, _updateEtaPanel, _updateOfferCountdown, _updatePaymentTimerDisplay, acceptCustomerQuote, activatePass, addressMatchesArea, animateCount, applyFilters, autoCancel, bookCategoryService, bookHousehelp, bookingDraftKey, buildSlots, buildTimeline, calcBase, campaignBuyPass, cancelBk, cancelReview, changeAccountPassword, checkPayStatus, checkQuickCoinsRewards, checkServicePassConsumption, cleanAddressForGeocoding, clearBookingDraft, clearHistory, clearQuotationResult, closeAcctMenu, closeCampaignModal, closePaymentModal, closeQuotationResult, closeReviewThanksModal, closeRewardModal, clrConfirmed, confirmQuotationBooking, consumeServicePassVisit, continueQuotationCheckout, declineCustomerQuote, doSearch, drawPassQR, drawQR, drawStepBar, extendTimer, fetchActiveCampaigns, fmt12, fmtDate, fmtTlTs, genOtp, geocodeAddress, getCategorySections, getEligibleQuotationPass, getEligibleWorkersForArea, getLocalBookings, getQty, getSize, goBack, goPage, handleBookingDraftChange, handleUpload, haversineKm, inWork, initHomeReviews, initializeCustomerSession, initiateBooking, isActivePage, isAdv, isBookingPageActive, isEmerg, istDateStr, loadAreas, loadAsset, loadCustomerQuotationRoute, loadCustomerRequests, loadPricing, negotiateCustomerQuote, normalizeBookings, notifyIfBackground, nowSlot, onAccepted, onAreaChange, onCashConfirm, onDateChange, onPayOk, onTimeChange, openAccount, openArrival, openBooking, openBookingForRole, openBookingFromSmart, openCampaignModal, openCategory, openDisputeModal, openLegacyBooking, openPaymentModal, openPhotoLightbox, openProfile, openQuickWallet, openQuotationCheckout, openReview, pickItem, populateAreaDropdown, prepareQuotationBenefits, qfBackToBookings, qfBookNow, qfCleaningRequest, qfClearBookingHistoryDetail, qfCompactBookingCard, qfCustomerWorkloadPanel, qfDemoQR, qfExpiredRequestHtml, qfIncomingQuoteSound, qfLoadError, qfObserveCustomerQuotes, qfOpenBookingDetail, qfPerformConfirmedLogout, qfPreferredFallback, qfQuoteAgreedSound, qfQuoteIncludedFee, qfQuotePriceMoney, qfRebookProfessional, qfResetBookingAccount, qfRespondWorkload, qfRestoreBookingListPosition, qfResumeServiceIntent, qfSetBookingView, qfSignedBookingPhoto, qfSyncBookingShift, qfSyncCleaningFields, qfSyncMobileMenuA11y, qfSyncPaymentChoice, qfSyncRecurrence, qfSyncUtensilFields, qfUtensilRequest, recoverCustomerDashboardSync, refreshAreaAvailabilityOnReturn, refreshCustomerBookings, renderAccount, renderBookings, renderCategoryPage, renderCustomerNegotiationActions, renderCustomerNegotiationHistory, renderCustomerQuote, renderCustomerRequests, renderHomeCats, renderHousehelp, renderMyPasses, renderOffers, renderQuotationRouteDetails, renderReviewTags, renderServices, renderStep, requireCustomer, restoreBookingDraft, revealAt, runSearch, saveBookingDraft, scheduleCustomerQuotationRefresh, selectPay, setBkBtn, setCustomerMode, setFilter, setLocalBookings, setRating, shouldReveal, showQuotationResult, signOut, signOutOtherDevices, spawnCoins, spawnConfetti, stars, startAreaAvailabilityRefresh, startArr, startBroadcast, startCustomerNegotiationSounds, startCustomerQuotationFallback, startCustomerQuotationRealtime, startPoll, stopAreaAvailabilityRefresh, stopCustomerNegotiationSounds, stopCustomerQuotationRealtime, stopPoll, submitCustomerCounterOffer, submitDispute, submitReg, submitReview, switchTab, syncBkDate, syncEmergFilters, syncQtyGroup, syncSizeGroup, tick, tickClock, toggleAcctMenu, toggleMenu, toggleReviewTag, toggleTimeline, toggleTracking, triggerOtp, tryQuery, updateAcc, updateArr, updateBookingProblemPlaceholder, updateLegacyPrice, updatePrice, updateTrackingMaps, verifyOtp, wCard

### /professional/dashboard

- Legacy markup: worker-dashboard.html
- Legacy controller: js/worker/dashboard.js
- Purpose: Availability, quotations, jobs, GPS, OTP and earnings
- React migration: PENDING
- Scripts: /assets/vendor/leaflet-1.9.4/leaflet.js, /js/common/config.js, /js/common/constants.js?v=task3-emergency-1, /js/common/dialog.js, /js/common/maps.js, /js/common/nav.js, /js/common/supabase.js?v=console-perf-1, /js/common/theme.js?v=theme-browser-scheme-2, /js/common/toast.js, /js/common/utils.js?v=road-route-icon-4, /js/worker/dashboard.js?v=xss-context-1, https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.118.0/dist/umd/supabase.js
- Styles: /assets/vendor/leaflet-1.9.4/leaflet.css, /css/common/theme.css?v=svg-icons-1, /css/worker/dashboard.css?v=workload-revision-1
- Detected tables: app_settings, areas, booking-photos, bookings, quote_negotiation_history, quotes, request_translations, worker_achievements, workers
- Detected RPCs: accept_booking, cancel_accepted_booking, get_available_jobs, get_emergency_disciplinary_state, get_worker_booking_customer_contacts, get_worker_requests_with_preference, get_worker_stats, qf_workload_revision, record_worker_session_activity, set_worker_availability, submit_quote, update_worker_location, verify_arrival_otp, verify_completion_otp, withdraw_quote, worker_respond_quote
- Named functions: _buildCustomerTrackMap, _clearGPSHeartbeat, _clearGPSRetry, _clearGPSWatch, _confirmBanLogoutRedirect, _destroyCustomerTrackMap, _drawOrUpdateRouteW, _forceBanLogout, _getActiveBookingIds, _getFreshFixWithFallback, _getFreshPosition, _gpsNeedsPublish, _gpsRegisterPublishFailure, _gpsReleaseStuckLocks, _handleGPSError, _isValidGPSFix, _loadAreasW, _photoCardRender, _prepareOnlineGPS, _publishGPS, _reattachTrackCustomerDom, _recoverWorkerGPS, _replayBanCrossAnimation, _requestGPSFix, _resolveCustomerLatLngW, _scheduleGPSRetry, _shouldTrackGPS, _startGPS, _stopGPS, _updateEtaPanelW, _warnGPS, achievementUnlocked, bookingEarningLabel, bookingsByTab, calBookingCountsByDate, calChangeMonth, calFormatDateLabel, calSelectDate, calculateQuotationEarnings, card, checkAndUnlockAchievements, checkWorkerQuoteSounds, checkWorkerRequestSounds, confirmAccept, confirmCancelAccepted, confirmReject, emergencyActionLabel, fetchCachedTranslations, formatQuotationEarnings, getWorkerTranslationLanguage, isWorkerEffectivelyAvailable, isWorkerEmergencyHours, loadBookings, loadQuotationPricing, loadQuotationRequests, loadRequestTranslations, loadStats, logout, markArrived, openAchievements, openCalendar, openEmergencyStanding, openOtpModal, openWorkerNegotiation, promptAccept, promptCancelAccepted, promptReject, qfOpenWorkload, qfPerformConfirmedLogout, qfSubmitWorkload, qfWithdrawWorkload, qfWorkerWorkloadPanel, recoverWorkerDashboardSync, refreshEmergencyStanding, renderAcceptanceRate, renderAchievements, renderCalendarBookingList, renderCalendarMonth, renderCancellationWarning, renderEarnings, renderJobCard, renderJobs, renderProfile, renderQuotationRequests, renderReliabilityPill, renderTimeline, renderWorkerNegotiationActions, renderWorkerNegotiationHistory, renderWorkerRank, renderWorkerTranslationContent, scheduleTranslationRetry, scheduleWorkerQuotationRefresh, section, setWorkerAvailability, showAchievementUnlockPopup, startWorkerNegotiationSounds, startWorkerQuotationRealtime, statusBadge, stopWorkerNegotiationSounds, stopWorkerQuotationRealtime, submitArrivalOtp, submitCompletionOtp, submitWorkerNegotiationResponse, submitWorkerQuotation, switchTab, syncGPS, syncWorkerDashboard, syncWorkerTranslationContext, tagScoreCard, tickClock, toDateKey, toggleAvailability, toggleEmergency, toggleTrackCustomer, updateCustomerTrackMaps, updateQuotationEarnings, updateTabCounts, updateWorkerShiftAvailability, updateWorkerTranslationDisplay, withdrawWorkerQuotation, workerQuoteSoundKey

### /professional/profile

- Legacy markup: worker-profile.html
- Legacy controller: js/worker/profile.js
- Purpose: Profile, document, preferences and account management
- React migration: PENDING
- Scripts: /js/common/config.js, /js/common/constants.js?v=task3-emergency-1, /js/common/dialog.js, /js/common/nav.js, /js/common/supabase.js?v=console-perf-1, /js/common/theme.js?v=theme-native-scheme-1, /js/common/toast.js, /js/common/utils.js?v=road-route-icon-4, /js/worker/profile.js?v=xss-context-1, https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.118.0/dist/umd/supabase.js
- Styles: /css/common/theme.css?v=svg-icons-1, /css/worker/profile.css
- Detected tables: areas, bookings, worker_achievements, workers
- Detected RPCs: get_worker_positive_tags, get_worker_stats, record_worker_session_activity
- Named functions: achievementIcon, cancelEdit, closeBadgesModal, fmtDate, loadAchievements, loadFeedbackTags, loadStats, logout, openBadgesModal, qfLoadProfileAreas, qfPerformConfirmedLogout, renderAll, renderBadges, renderDetails, renderEarnings, renderFeedbackTags, renderHero, renderPerf, saveProfile, startEdit, tagCard

### /admin

- Legacy markup: admin.html
- Legacy controller: js/admin/admin.js
- Purpose: MFA administration, users, workers, bookings, pricing and analytics
- React migration: PENDING
- Scripts: /js/admin/admin.js?v=xss-context-1, /js/common/constants.js?v=task3-emergency-1, /js/common/dialog.js, /js/common/supabase.js?v=console-perf-1, /js/common/theme.js?v=theme-browser-scheme-2, /js/common/utils.js?v=road-route-icon-4, https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.118.0/dist/umd/supabase.js
- Styles: /css/admin/admin.css?v=final-auth-motion-1, /css/common/theme.css?v=svg-icons-1
- Detected tables: app_settings, bookings, campaigns, disputes, emergency_activity_logs, emergency_disciplinary_records, emergency_reinstatement_history, emergency_shift_history, reviews, service_catalog, user_passes, users, worker-documents, worker_bans, workers
- Detected RPCs: get_emergency_disciplinary_state, is_admin, reinstate_emergency_eligibility, review_emergency_violation
- Named functions: _fmtDateTime, _formatBanDurationLabel, _getServiceNamesByBookingId, _renderVerifyResultIcon, _replayBanTickAnimation, addSegment, adminIcon, adminLogin, adminLogout, adminRatingStars, changeEmergencyReportDate, checkAdminRole, clearEmergencyReportData, closeAdminNav, closeBanModal, closeCampaignForm, closeEmergencyReport, confirmBanWorker, deleteCampaign, denyAccess, emBadge, emDateKey, emDefaultDate, emDisciplinaryActionLabel, emDuration, emFetchAll, emIsCompleted, emPercent, emProgress, emStatus, emStatusLabel, emTime, frame, hideAllPasswords, initAdminApp, initAdminIcons, loadBannedWorkers, loadBookingMoney, loadCampaigns, loadDisputes, loadEmergencyMonitoring, loadPasses, loadPricingAdmin, loadReviews, loadUsers, loadWorkersFull, openAdminDocView, openAdminImgView, openBanModal, openCampaignForm, openDisciplinaryDetails, openEmergencyReport, publishCampaign, qfAdminLoginImpl, qfAdminShowMfa, qfAdminSkeletonError, qfAdminVerifyMFA, qfInitLoginStatusModal, qfInitPasswordVisibility, qfLoginStatus, qfPaintStatus, qfPerformConfirmedLogout, qfSetPasswordVisibility, queueAdminRefresh, renderAnalytics, renderBannedWorkersTable, renderCampaignsTable, renderDisputesTable, renderEmergencyActivity, renderEmergencyHistory, renderEmergencyOverview, renderEmergencyReport, renderEmergencyTimeline, renderPassesTable, renderPricingAdmin, renderReviewsTable, renderUsersTable, renderWorkersTable, resolveDispute, saveService, saveSetting, setWorkerVerification, showLoginForm, submitEmergencyDisciplinaryAction, summarizeBookingMoney, switchAdminTab, syncAdminNavigation, tickAdminClock, toggleAdminNav, toggleCampaignStatus, toggleCoinPriceField

## Shared architecture

- Theme: components/theme-provider.tsx
- Routing: lib/routes.ts
- Constants: lib/constants.ts
- Configuration: lib/config.ts
- Supabase browser client: lib/supabase.ts
- Authentication and MFA: lib/auth.ts
- Shared utilities: lib/utils.ts
- CSP: proxy.ts
- 404: app/not-found.tsx
- Assets: public/assets
- Styles: public/css

## Preservation requirements

- No redesign or pricing changes.
- Preserve every existing service category and business workflow.
- Preserve SQL, RLS, RPCs, storage, Edge Functions and authentication.
- Preserve QuickCoins, QuickPass, preferred bookings and workload revisions.
- Preserve existing animations, responsive behavior and theme keys.
- Do not expose legacy source or database files through public.
- Do not merge into main before approval.

## Tracked source inventory

- .editorconfig
- .gitattributes
- .gitignore
- .vercelignore
- 404.html
- LICENSE
- README.md
- admin.html
- assets/fonts/.gitkeep
- assets/icons/.gitkeep
- assets/images/customer-dashboard.png
- assets/images/favicon.svg
- assets/images/landing-page.png
- assets/images/live-tracking.png
- assets/images/location-selection.png
- assets/images/mobile-dark-mode.png
- assets/images/og-cover.png
- assets/images/price-negotiation.png
- assets/images/professional-dashboard.png
- assets/images/quotation-comparison.png
- assets/logos/.gitkeep
- assets/vendor/leaflet-1.9.4/LICENSE
- assets/vendor/leaflet-1.9.4/images/layers-2x.png
- assets/vendor/leaflet-1.9.4/images/layers.png
- assets/vendor/leaflet-1.9.4/images/marker-icon-2x.png
- assets/vendor/leaflet-1.9.4/images/marker-icon.png
- assets/vendor/leaflet-1.9.4/images/marker-shadow.png
- assets/vendor/leaflet-1.9.4/leaflet.css
- assets/vendor/leaflet-1.9.4/leaflet.js
- assets/vendor/leaflet-1.9.4/leaflet.js.map
- auth.html
- css/admin/admin.css
- css/auth/auth.css
- css/common/theme.css
- css/customer/index.css
- css/landing/landing.css
- css/worker/dashboard.css
- css/worker/profile.css
- database/.gitkeep
- docs/API.md
- docs/ARCHITECTURE.md
- docs/CHANGELOG.md
- docs/DATABASE.md
- docs/DEPLOYMENT.md
- docs/PRD.md
- docs/ROADMAP.md
- docs/SECURITY.md
- docs/SRS.md
- docs/TESTING.md
- docs/USER_GUIDE.md
- docs/VERIFICATION.md
- favicon.ico
- index.html
- js/admin/admin.js
- js/auth/auth.js
- js/common/config.js
- js/common/constants.js
- js/common/dialog.js
- js/common/maps.js
- js/common/nav.js
- js/common/supabase.js
- js/common/theme.js
- js/common/toast.js
- js/common/utils.js
- js/customer/index.js
- js/landing/landing.js
- js/worker/dashboard.js
- js/worker/profile.js
- landing.html
- robots.txt
- sitemap.xml
- sql/README.md
- sql/functions.sql
- sql/indexes.sql
- sql/migrations.sql
- sql/policies.sql
- sql/rollback.sql
- sql/scheduled_jobs.sql
- sql/schema.sql
- sql/seed.sql
- sql/storage.sql
- sql/verify_snapshot.sql
- sql/worker_live_location_migration.sql
- supabase/.gitignore
- supabase/config.toml
- supabase/functions/deno.json
- supabase/functions/deno.lock
- supabase/functions/geoapify-proxy/index.ts
- supabase/functions/translate-request/index.ts
- vercel.json
- worker-dashboard.html
- worker-profile.html

## Customer quotation and checkout checkpoint
- Quote accept, decline, history and counteroffer components implemented.
- Checkout preparation, QuickPass and QuickCoins eligibility implemented.
- Simulated cash and GPay confirmation use the existing confirm_quote_booking RPC.
- Original financial calculations remain backend-authoritative.
- My Bookings, OTP, tracking, account, offers, passes and authenticated browser verification remain pending.

## Booking lifecycle checkpoint
- Booking list, details, secure OTP display and identity reveal implemented.
- Cancellation, reviews, disputes and workload revision actions connected.
- Live GPS, authenticated road routing, signed photos and preferred rebooking implemented.
- Reward popup, account, wallet, offers, pass management and browser parity verification remain pending.


### Step 7B - Final customer integration

- Account details, history and password update implemented.
- Quick Wallet and server-credited reward acknowledgement implemented.
- Campaign popup, countdown, Offers and My Passes implemented.
- Pass activation uses existing server RPC; no client wallet writes.
- GPay pass purchase remains simulated; never sends real funds.
- Missing customer profile repair uses verified identity and insert-only recovery.
- Preferred request fallback and authenticated quotation road routing restored.
- Live GPS speed smoothing and marker interpolation restored.
- Authenticated customer notification sound handling implemented.
- Zero-total QuickCoins checkout uses existing permitted cash RPC value with zero payable; customer display remains QuickCoins.
- SQL, policies, Edge Functions, existing pricing and commission formulas unchanged.
- Desktop/mobile browser parity, live audio and authenticated end-to-end workflows require runtime verification.


## Step 8 - Worker profile checkpoint
- React and strict TypeScript professional profile.
- Original worker profile markup and stylesheet retained.
- Authenticated worker access and banned-worker redirect.
- Existing worker stats, achievements and positive tags RPCs.
- Existing profile updates, validated areas and recent earnings.
- Logout activity RPC maintained.
- Worker dashboard migration remains pending.
- Authenticated runtime and browser visual parity remain pending.


## Step 8 - Worker dashboard core checkpoint
- Dashboard route, original JSX, role gate and protected reads.
- Server statistics, earnings, professional rank and emergency standing.
- Booking tabs, calendar and upcoming booking timeline.
- Incoming service requests, quote summaries and earnings previews.
- Realtime booking/worker/quote subscriptions and polling.
- Existing earned achievements displayed.
- Availability/GPS, booking mutations, OTP/photos, negotiation,
  translation, workload revision actions and achievement unlocking pending.
- Production deployment and browser parity pending.


## Step 8 - Worker operational actions checkpoint
- Normal and emergency availability RPC integration.
- Fresh GPS checks before Online status and active booking tracking.
- Booking acceptance, local rejection and accepted booking cancellation.
- Server verified arrival/completion OTP and optional compressed photos.
- Secure assigned customer contact RPC.
- Customer-approved workload revisions and withdrawal.
- Negotiation, translation, tracking map, achievement unlocking and sounds pending.
- Live authenticated workflows and visual parity pending.

## Step 8 - Final worker implementation
- Quotation submission, withdrawal and three-round negotiation connected to original RPCs.
- Language/version scoped translation caching and sequential retries.
- Accepted-job customer map, reverse geocoding and existing authenticated road routing.
- Original 19 achievements and persisted unlocks; worker notification sounds.
- Live authenticated workflows and desktop/mobile parity require browser verification.


## Step 9 - Admin React implementation
- Admin access, verified TOTP MFA and server is_admin authorization.
- Ten original admin sections, original CSS and React-managed data and actions.
- Existing campaign, pricing, dispute, verification, ban and emergency RPC contracts preserved.
- Live admin workflows, animations and desktop/mobile visual parity require browser verification.
