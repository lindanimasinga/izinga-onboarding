# Changelog

## [1.34.0] — 2026-12-19

**Release type:** Security Patch Release — Pentest Remediation (SEC-PII-01 / ONB-SEC-get-user-jwt).

**Release gates:**
- Code Review PASS on bugfix/ONB-SEC-get-user-jwt before merge to develop.
- Full unit suite green on develop (39ac100).
- QA full regression pass on release/1.34.0: PENDING (Gate 2 not yet complete).
- Release approved by Lindani Masinga: PENDING.

**Finish-blockers before release/*→main:**
1. Manual mode required (auto-mode classifier blocks `git flow release finish`).
2. ijudi-api 1.26.0 must be live before this frontend deploys (authenticated `/user` gate).
3. QA full regression PASS on this release branch.

**Deployment sequence:** Deploy ijudi-api 1.26.0 first. `getCustomerByPhoneNumber` and
`getCustomerById` now send a Firebase JWT; without the backend update, the dashboard and
profile flows would receive HTTP 401 on every user lookup.

**Rollback:** `firebase hosting:rollback` to 1.33.0. Rolling back removes the JWT headers on
user-lookup calls. Only safe if ijudi-api is simultaneously rolled back to 1.25.0 — otherwise
the backend will start returning 401 for requests that have no token.

### Changes

**SEC-PII-01 / ONB-SEC-get-user-jwt — JWT on user lookup calls**
- [SECURITY] `IzingaOrderManagementService.getCustomerByPhoneNumber()` and `getCustomerById()`
  now attach a Firebase Bearer JWT via the HTTP client. These are the two calls that the
  dashboard, pending-approvals, and profile flows use to fetch user profiles, and they were the
  primary unauthenticated entry points flagged by the pen-test.

---

## [1.33.0] — 2026-12-15

**Release type:** Minor Feature Release. EWALLET-HELP-01 Scope 3 (the public `/ewallet-help` page) and EWALLET-HELP-02 (copy corrections).

**Release gates:**
- Code Review PASS: Scope 3 (ac92c47, ce7adc3), then EWALLET-HELP-02 rounds 1 and 2 (f55ea48, 51d14a2).
- Legal review EWALLET-HELP-02: APPROVED WITH CHANGES, with RC-01 and RC-02 applied. The FNB help number 087 575 9405 and the R5,000 balance were verified on FNB's live page.
- Lindani's decisions on 2026-12-15:
  - no fees mentioned; refer to FNB's guide;
  - limits deferred to FNB.
- Testing:
  - full unit suite 1024/1024;
  - dev and prod builds clean;
  - light and dark rendered at 375 and 1280 px.
- Release approved by Lindani Masinga on 2026-12-15.

**Deployment sequence:** izinga-onboarding web deploy (Firebase Hosting, onboarding target). ijudi-api 1.25.0 is already live; its `driver_payout_completed_ewallet` "Read More" button links to this page.

**Rollback:** `firebase hosting:rollback` to 1.32.0. This removes `/ewallet-help`, so the WhatsApp "Read More" link would break. Avoid rolling back while eWallet payout results are being submitted.

**Known follow-up (not gating):** the disclaimer's `opacity: 0.75` reduces the FNB link contrast inside it to about 3.9:1. This dates from Scope 3 and is reviewer NOTE-01.

### EWALLET-HELP-01 Scope 3 — Public /ewallet-help page and withdrawal links (ac92c47, ce7adc3)

- [FEATURE] New public route `/ewallet-help` with `EwalletHelpComponent` — no auth guard, accessible signed-out (OA-04). Page has four sections: shop till, FNB ATM, PIN & Limits, and Need help? with dial and call buttons.
- [FEATURE] "How to withdraw your eWallet payout →" link added to `payout-details.component.html` (unconditional).
- [IMPROVED] `user-update.component.html` eWallet section: inaccurate "can be Withdrawn on any FNB ATM" label replaced with payout description and routerLink to `/ewallet-help`.
- [TESTS] 27 new unit tests across `ewallet-help.component.spec.ts`, `user-update.component.spec.ts`, and `payout-details.component.spec.ts` covering AC-DS-01..AC-DS-23 and code review fixes FIX-01/FIX-02.

### EWALLET-HELP-02 — Remove fee wording; add FNB guide reference (this branch)

- [CHANGED] `/ewallet-help` — removed all fee and cost statements: `atmCostNote` constant (and its comment) deleted from `EwalletHelpComponent`; "FREE" badge removed from Section 1; "Withdrawing at a shop till is free." notice removed; ATM cost-note `<p>` and its comment removed. Per CEO decision 2026-12-15 — do not state fee amounts; direct users to FNB's own page.
- [CHANGED] `/ewallet-help` — added FNB guide reference in the "Need help?" section: "For current FNB eWallet charges and limits, visit FNB's eWallet page." linking to `https://www.fnb.co.za/ways-to-bank/ewallet.html` with `target="_blank" rel="noopener noreferrer"`.
- [CHANGED] `/ewallet-help` — updated payout destination wording from "registered mobile number" / "registered cellphone number" to "the FNB eWallet number saved in your iZinga profile" — aligns with 1.32.0 eWallet number entry change.
- [CHANGED] `/ewallet-help` — disclaimer updated: removed fee-verification attribution ("verified against FNB's eWallet Pricing Guide, effective 1 July 2026 – 30 June 2027"); replaced with neutral statement "Withdrawal charges and limits are set by FNB and may change" with link to FNB's eWallet page.
- [TESTS] Removed two spec blocks that tested removed elements (`AC-DS-08: fee wording`, `AC-DS-16: FREE badge`). Added five new tests for `EWALLET-HELP-02`: no R12/free/fee text, FNB link href/target/rel, and destination wording.
- [CHANGED] CSS: removed `.ewallet-cost-note` and `.ewallet-free-badge` rule blocks (elements removed from template).

### EWALLET-HELP-02 round 2 — Phone number, limits, PIN, and URL correction

Legal review RC-01 (blocking) + RC-02 (recommended, resolved) + Lindani CEO decision on limits 2026-12-15.

- [FIXED] **RC-01 — Phone number:** Replaced incorrect FNB helpline 087 392 5538 (unverified) with confirmed FNB eWallet Call Centre **087 575 9405** (source: live FNB send-money page). Hours corrected from "Monday – Saturday" to "Monday – Sunday, 08:00 – 19:00". Removed unverified "call or WhatsApp" label — FNB's page lists this as a call centre only.
- [CHANGED] **Limits (CEO decision):** Removed the R3,000 daily withdrawal line and the R14,000 balance line. R14,000 applies to eWallet eXtra only; standard FNB eWallet cap is R5,000 — stating R14,000 risks misleading standard eWallet holders. Replaced both with one line: "Daily withdrawal and balance limits are set by FNB — see FNB's eWallet page for the current limits." (links to FNB send-money URL).
- [CHANGED] **PIN validity:** Removed "16 hours" claim (not stated on FNB's live page). New wording: "Your PIN is only valid for a limited time — FNB's SMS will tell you how long. If it expires, dial *130*277# again to get a new one."
- [CHANGED] **FNB URL:** Updated all three FNB links from `https://www.fnb.co.za/ways-to-bank/ewallet.html` (now redirects) to the final URL `https://www.fnb.co.za/send-money/index.html`. Redirect dependency removed.
- [IMPROVED] **Link visibility (reviewer NOTE-02):** Added scoped CSS rule `a[href^="https://www.fnb.co.za"] { text-decoration: underline; }` to `ewallet-help.component.css`. Provides non-colour visual cue for FNB links without affecting global styles or `.btn`-styled anchors.
- [TESTS] Updated `AC-DS-05` to assert `tel:0875759405` present and `tel:0873925538` absent. Updated three `EWALLET-HELP-02: FNB guide link` tests to use send-money URL. Added seven new tests: help number present/absent, no R14,000/R3,000/"16 hours", no old URL, ≥2 send-money links (1017 → 1024).

---

## [1.32.0] — 2026-12-14

**Release type:** Minor Feature Release (P0 — eWallet payout reliability + email-optional BLOCKER fix)

**Release gates:** Code Review PASS (7917b2c, 315c8a1, 9499fd4) · QA sign-off on 9499fd4 (25/25 ACs, contrast 6.55:1 light / 6.01:1 dark, spacing at 375/768/1280 both themes) · 992/992 unit tests, dev + prod builds clean · Release approved by Lindani Masinga 2026-12-14.

**Summary:** Replaces silent login-number pre-population for eWallet payouts with explicit double-entry. Drivers must enter and confirm their FNB eWallet number; existing eWallet users see their saved number pre-loaded. Email Address is made optional across user-update, business-update, and admin user-management; a dashboard redirect loop for email-less drivers is fixed.

### Changes

- [FEATURE] eWallet Number double-entry: `user-update.component` — both "eWallet Number" and "Confirm eWallet Number" fields replace the old hidden phone-number pre-fill. New users get empty fields; existing EWALLET users see their saved `bank.accountId` pre-loaded. Editing the primary field clears the confirm. SA mobile validation (`0[678]XXXXXXXX`); normalises `+27`/`27` prefix to `0XXXXXXXXX` on save (REQ-01..16, AC-01..16).
- [FIXED] eWallet `ewalletSelected()` no longer assigns `bank.accountId = mobileNumber`. The login number is never used as the payout destination (REQ-01, REQ-02).
- [IMPROVED] eWallet toggle restore: switching Bank Account → eWallet restores the saved EWALLET accountId if present, or clears fields if not (REQ-04, AC-05, AC-12).
- [FIXED] Email Address — user-update: email is now optional. Red asterisk removed; format validation retained on non-empty input; blank email sends `null` not `""` to prevent backend 400 (REQ-18..24, AC-17..21).
- [FIXED] Dashboard redirect loop BLOCKER: `isProfileCompleteForTerms` no longer includes `emailAddress` in `requiredFields`. Email-less drivers no longer cycle dashboard → profile → dashboard (REQ-25, AC-22..23).
- [IMPROVED] Business-update: store email `required` attribute removed; blank email sends `null` before API call (REQ-26, AC-24).
- [IMPROVED] Admin user-management: blank email in create/edit paths normalised to `null` before `registerCustomer`/`updateCustomer` calls; prevents HTTP 400 (REQ-27, AC-25).

### Breaking changes

None. Pure frontend change. Backend API contracts unchanged (backend email normalisation deferred to ONB-EWALLET-01b).

### Deployment sequence

`izinga-onboarding` web deploy — standalone. No other repo needs to deploy simultaneously.

### Rollback steps

1. Firebase Hosting: `firebase hosting:rollback --project ijudi-d19bd` (or select release v1.31.0 in the Firebase Hosting console history for target `onboarding-izinga`).
2. Pure frontend deploy — no database migration, no API contract change.
3. Note: rolling back restores the login-number pre-population for eWallet and re-blocks email-less drivers on the dashboard.

### Open follow-ups (not gating this release)

- ONB-EWALLET-01b: backend email normalisation (B-01..B-06) — deferred.
- Admin user-management create eWallet pre-population from mobileNumber (out of scope per brief).

---

## [1.31.0] — 2026-12-11

**Release type:** Patch Release (P1 — ADMIN-only input constraint increase, no API change)

**Summary:** Increases the `maxlength` on the "Card heading" text input at `/admin/cards` from 16 to 25 characters, and raises the matching defence-in-depth cap in `QrCardService.generateCards` from `slice(0, 16)` to `slice(0, 25)`. CEO-directed change — Lindani Masinga. No other behaviour, layout, or API change.

### Changes

- [IMPROVED] QR card generator — ADMIN `/admin/cards` only: `maxlength` on the `#cardHeading` input increased from `16` to `25`. The backend `fitFont` logic in `ijudi-api` `QRCodeService` will shrink the printed text to fit at longer headings; a 25-character heading will print smaller than a 16-character one. Backend-side enforcement of the 25-character limit is a separate follow-up.
- [IMPROVED] `QrCardService.generateCards` defence-in-depth cap updated from `slice(0, 16)` to `slice(0, 25)` to remain consistent with the template constraint.
- [UPDATED] Component spec: test `(8)` name and string updated to 25 characters; test `(11)` name and DOM assertion updated from `'16'` to `'25'`; new test `(14)` added — asserts that a 25-character heading is passed verbatim (trimmed) to the service.
- [UPDATED] Service spec: test `(6)` name, input string, and expected result updated to reflect the 25-character cap.

### Breaking changes

None. Pure frontend change. The `heading` query parameter is still additive and optional. The backend accepts any heading length it receives; the frontend cap is a UX constraint only.

### Deployment sequence

`izinga-onboarding` web deploy — standalone. No other repo needs to deploy simultaneously.

### Rollback steps

1. Firebase Hosting: `firebase hosting:rollback --project ijudi-d19bd` (or select release v1.30.0 in the Firebase Hosting console history for target `onboarding-izinga`).
2. Pure frontend deploy — no database migration, no API contract change.

### Smoke test plan

1. Log in as an ADMIN user, navigate to `/admin/cards` — page loads; the "Card heading" text field is visible.
2. Enter exactly 25 characters in the heading field — expected: all 25 characters accepted; the 26th character is not accepted (maxlength enforced by the browser).
3. Enter a 25-character heading and generate a 2-card batch — expected: zip download succeeds; request URL contains all 25 characters in the `heading` parameter.
4. Enter `TEST HEADING` and generate — expected: zip download succeeds; request URL contains `heading=TEST+HEADING`.

### Post-deployment monitoring

- 15 min: Confirm `/admin/cards` loads in production for an ADMIN user; card heading field accepts 25 characters.
- 1 hour: No increase in error reports from admin users.

### Gate citations

CEO-directed change (Lindani Masinga, 11 Dec 2026). PO ruling: approved for implementation; SA/Security/Design/Legal/Marketing not required. Code Review: PASS (iZinga Code Reviewer, 11 Dec 2026 — PR #80, 957/957 tests, dev + prod builds clean). Manual check: heading field verified by hand on local `/admin/cards` (ADMIN test session) — 27 characters typed, 25 accepted. Release authorised by Lindani Masinga in chat, 11 Dec 2026 ("release when all tests pass including manual checks").

---

## [1.30.0] — 2026-12-11

**Release type:** Feature Release (P2 — new iZinga Card screen with D1 dark and D5 light themes, PDF download, theme toggle)

**Summary:** Introduces the full D1 dark and D5 light iZinga Card screens with PDF download and theme toggle for drivers and store admins (PRs #78 and #79), including production bundle budget fix via dynamic import of jsPDF/html2canvas, TAP TO PAY heading for non-store-admin users, SCAN TO PAY for store admins, D1 trust line, D1 logo aspect fix, removed QR centre logo, and D5 QR width set to 268 px.

### Changes

- [NEW] D1 dark iZinga Card screen (PR #78, commit af07d38): full dark-themed card at `/indivisuals/card` and `/business/card`; QR code, profile photo, name, mobile number; PDF download; theme toggle between D1 and D5.
- [NEW] D5 light iZinga Card screen (PR #78, commit af07d38): full light-themed card; same layout and PDF download as D1; reachable via theme toggle.
- [NEW] PDF download (PR #78, commit af07d38): downloads a PDF of the currently displayed card; filename format `iZinga_Card_<name>_<mobile>.pdf`.
- [FIX] Production bundle budget violation — dynamic import of jsPDF and html2canvas (PR #79, commit 92406a3): lazy-loads the PDF libraries only on download click to keep the initial bundle within Angular's configured budget; `ng build --configuration=production` now passes without budget warnings.
- [FIX] D1 logo aspect ratio corrected (PR #79, commit 92406a3): logo no longer stretches or squashes on the dark card.
- [NEW] D1 trust line "Secure card payment via iZinga Pay" (PR #79, commit 92406a3): appears below the QR on the D1 dark card.
- [IMPROVED] Non-store-admin card heading renamed from "TIP ME" to "TAP TO PAY" (PR #79, commit 92406a3); store-admin card continues to show "SCAN TO PAY" as established by previous releases.
- [IMPROVED] QR centre logo removed (PR #79, commit 7cee1a6): QR code is now clean with no overlaid logo.
- [IMPROVED] D5 QR width set to 268 px (PR #79, commit 7cee1a6): consistent sizing on the light card.

### Breaking changes

None. No REST API endpoint, response shape, enum, MCP tool name, JWT/auth token structure, or query-parameter contract changes. Purely additive frontend feature.

### Deployment sequence

`izinga-onboarding` web deploy — standalone. No backend change required; `ijudi-api` v1.21.0 (live) already supports the QR and card endpoints used.

### Rollback steps

1. Firebase Hosting: `firebase hosting:rollback --project ijudi-d19bd` (or select release v1.29.0 in the Firebase Hosting console history for target `onboarding-izinga`).
2. Pure frontend deploy — no database migration, no API contract change. Rolling back to v1.29.0 is safe independently and simply removes the D1/D5 card screens and PDF download.

### Smoke test plan

1. Navigate to `/[role]/verify` as a non-admin user — OTP verification flow loads; no regression in sign-in path.
2. Log in as a messenger/driver, navigate to `/indivisuals/card` — D1 dark iZinga Card loads; QR code visible; heading reads "TAP TO PAY"; trust line "Secure card payment via iZinga Pay" is present; no QR centre logo; profile photo and name displayed.
3. Click the theme toggle on the D1 card — D5 light card loads; QR code visible at 268 px wide; layout correct.
4. Click the PDF download button on D1 — PDF downloads; filename contains `iZinga_Card_`; no JavaScript errors in console; browser does not hang (dynamic import completes).
5. Click the PDF download button on D5 — PDF downloads successfully; correct light-theme layout captured.
6. Log in as a store admin, navigate to `/business/card` — card loads with heading "SCAN TO PAY"; D1 and D5 themes both work; PDF download works.
7. Run `ng build --configuration=production` — build completes with no budget errors or warnings.

### Post-deployment monitoring

- 15 min: Confirm `/indivisuals/card` and `/business/card` load in production; correct headings ("TAP TO PAY" / "SCAN TO PAY") visible; trust line present on D1.
- 15 min: Confirm PDF download triggers in production without errors.
- 1 hour: No increase in error reports from drivers, messengers, or store admins.
- 24 hours: Growth & Analytics to monitor for anomalies in card-screen visits, PDF download events, and overall session error rate.

### Gate citations

- PO authorization: Lindani Masinga — direct authorization ("release when all checks pass").
- Code Review: PASS — iZinga Code Reviewer, 2026-12-11 on commit 92406a3 (https://github.com/lindanimasinga/izinga-onboarding/pull/79#issuecomment-7600741801) and on delta 7cee1a6 (https://github.com/lindanimasinga/izinga-onboarding/pull/79#issuecomment-7609935503); Design System review done and fixes applied.

**Approved by:** Lindani Masinga — 2026-12-11

---

## [1.29.0] — 2026-12-10

**Release type:** Patch Release (P1 — ADMIN-only copy correction, no functional change)

**Summary:** Updates the helper text below the "Card heading" field on the ADMIN-only `/admin/cards` QR card generator from `Leave blank to use the default heading "SCAN TO TIP".` to `Leave blank to use the default heading "SCAN TO PAY".`, reflecting the production backend default introduced in `ijudi-api` v1.21.0 (PR #77, commit 38f989f).

### Changes

- [IMPROVED] QR card generator helper text — ADMIN `/admin/cards` only (PR #77, commit 38f989f): the `#cardHeadingHelp` hint text is updated from `"SCAN TO TIP"` to `"SCAN TO PAY"` to match the backend default that has been live in `ijudi-api` v1.21.0 since 2026-12-10. No functional change — the field behaviour, validation, and service call are unchanged; only the displayed hint string is corrected.
- [NEW] 1 new component unit spec `(13) #cardHeadingHelp shows the updated default heading "SCAN TO PAY"` — asserts the DOM element contains the corrected string. Total suite: 933 tests (1 new, 932 from v1.28.0 baseline), 0 failures.

### Breaking changes

None. Pure frontend copy change. No API contract, routing, data model, Firebase schema, JWT, MCP tool, or query-parameter changes.

### Deployment sequence

`izinga-onboarding` web deploy — standalone. `ijudi-api` v1.21.0 is already live in production (prerequisite satisfied — AC-04).

### Rollback steps

1. Firebase Hosting: `firebase hosting:rollback --project ijudi-d19bd` (or select release v1.28.0 in the Firebase Hosting console history for target `onboarding-izinga`).
2. Pure frontend deploy — no database migration, no API contract change. Rolling back to v1.28.0 is safe independently and simply reverts the helper text to `"SCAN TO TIP"`; the backend continues to default to `"SCAN TO PAY"` for blank headings, which is a minor UX discrepancy but not a functional regression.

### Smoke test plan

1. Navigate to `/[role]/verify` as a non-admin user — OTP verification flow loads; no regression in sign-in path.
2. Log in as an ADMIN user, navigate to `/admin/cards` — page loads; the "Card heading" text field is visible.
3. Inspect the helper text below the "Card heading" field — expected: text reads exactly `Leave blank to use the default heading "SCAN TO PAY".`; must NOT contain `SCAN TO TIP`.
4. Leave the "Card heading" field blank and generate a 2-card batch — expected: zip download succeeds; `heading` query parameter absent from request URL; cards render with the backend default "SCAN TO PAY".
5. Enter `TEST PAY` in the "Card heading" field and generate — expected: zip download succeeds; request URL contains `heading=TEST+PAY` (or `heading=TEST%20PAY`).

### Post-deployment monitoring

- 15 min: Confirm `/admin/cards` loads in production for an ADMIN user; helper text shows `"SCAN TO PAY"`.
- 15 min: Confirm blank-heading card generation produces cards labelled "SCAN TO PAY".
- 1 hour: No increase in error reports from admin users.
- 24 hours: Growth & Analytics to confirm no anomaly in admin usage patterns.

### Gate citations

- PO addendum: Lindani Masinga — direct authorization 2026-12-10 ("Yes, change it"); PO-APPROVED.
- Backend prerequisite: `ijudi-api` v1.21.0 live in production (tag `1.21.0` on master `81c130b7`, deploy run https://github.com/lindanimasinga/ijudi-api/actions/runs/48623546269 succeeded); SCAN TO PAY default confirmed on rendered DARK and LIGHT cards.
- Code Review: PASS — iZinga Code Reviewer, 2026-12-10 (933/933 tests, `ng build` dev + prod green, commit 38f989f; PR #77 comment https://github.com/lindanimasinga/izinga-onboarding/pull/77#issuecomment-7597637337).

**Approved by:** Lindani Masinga — 2026-12-10

---

## [1.28.0] — 2026-12-10

**Release type:** Feature Release (P2 — ADMIN-only enhancement)

**Summary:** Adds an optional "Card heading" text field (max 16 characters, blank defaults to "SCAN TO TIP") to the ADMIN-only QR Tip Card Generator at `/admin/cards`, and extends `QrCardService.generateCards` with an optional `heading` argument sent as the `heading` query parameter only when non-blank (PR #76, commit 0584e2d).

### Changes

- [NEW] Optional card heading on QR tip card generator (PR #76, commit 0584e2d): a "Card heading" text input (`id="cardHeading"`) is added to the `/admin/cards` form between the theme selector and the Generate button. The input accepts up to 16 characters (`maxlength="16"`); the helper text reads exactly: `Leave blank to use the default heading "SCAN TO TIP".` Leading and trailing whitespace is trimmed before the blank/non-blank decision — a whitespace-only entry is treated as blank, and the `heading` query parameter is omitted entirely; a non-empty trimmed value is sent via `HttpParams`. The input is disabled while `isLoading` is true. The `formValid` guard is unchanged — the field is fully optional. Requirements REQ-01 through REQ-12 from the PO addendum 2026-12-10 are all met.
- [NEW] `QrCardService.generateCards` optional `heading` parameter: the service gains a third optional argument `heading?: string`; it trims and slices the value to 16 characters before sending (defence-in-depth), and omits the parameter entirely when blank. The service comment is updated to document the new parameter. 6 new service unit specs added: heading sent when provided, omitted for empty string, omitted for whitespace-only, omitted for `undefined`, trimmed before send, sliced to 16 characters if over limit.
- [NEW] 7 new component unit specs for `QrCardGeneratorComponent`: `formValid` with blank heading, `formValid` with 16-character heading, `onSubmit` passes trimmed heading, `onSubmit` passes `undefined` on blank input, `onSubmit` passes `undefined` on whitespace-only input, maxlength + disabled DOM assertion, download filename unchanged when heading is set. Total suite: 932 tests (13 new, 919 from v1.27.0 baseline), 0 failures.

### Post-release backlog notes (not blocking, raised by design review 2026-12-10)

1. **"Max 16 characters." helper text**: the design system review suggested an optional below-field hint (e.g. `Max 16 characters.`) to reinforce the cap visually. Not required for release; tracked for a future minor update.
2. **App-wide `text-muted` helper contrast audit**: a broader audit of `text-muted` usages across all templates against WCAG AA contrast in both light and dark themes. Not blocking; separate backlog ticket.

### Known caveats (accepted, carried forward from v1.27.0)

1. **QR page LIGHT theme has no effect**: the `theme` parameter is sent to the backend but `GET /generateQRCodes` ignores it until `feature/qr-card-theme` ships in `ijudi-api`. Both LIGHT and DARK selections currently produce the same card images. This is a known, accepted limitation.
2. Similarly, the new `heading` query parameter is accepted by production `GET /generateQRCodes` but its visual effect depends on the backend implementation. The endpoint already accepts the parameter per gate evidence.

### Known issues carried forward (not part of this release)

1. Firebase async auth-restore race: `firebase.service.ts:154` reads `auth.currentUser` synchronously while Firebase Auth restores its session from IndexedDB — an admin landing on a deep link during that window gets bounced to `/business/verify`. Needs its own ticket.
2. UAT environment gap: every store in the UAT admin test account routes to `/business/tier-select/{storeId}` instead of store management. Separate gap.
3. Minor code duplication: `new HttpHeaders({...this.headers, Authorization: ...})` is constructed in multiple methods in `izinga-order-management.service.ts`; a `buildAuthHeaders(token)` helper would converge them. Non-blocking.
4. `ijudi-api` UAT returns HTTP 500 "Access Denied" for unauthenticated admin calls where prod returns 401 — Spring Security exception-handler config divergence, separate repo/ticket.

### Breaking changes

None. Pure frontend change. No API contract, routing, data model, Firebase schema, JWT, or MCP tool changes. The `heading` query parameter is additive and optional — omitting it preserves existing behaviour identically.

### Deployment sequence

`izinga-onboarding` web deploy — standalone. No other repo needs to deploy simultaneously.

### Rollback steps

1. Firebase Hosting: `firebase hosting:rollback --project ijudi-d19bd` (or select release v1.27.0 in the Firebase Hosting console history for target `onboarding-izinga`).
2. Pure frontend deploy — no database migration, no API contract change. Rolling back to v1.27.0 is safe independently and simply removes the card heading field from the UI; the backend ignores the absence of the parameter.

### Smoke test plan

1. Navigate to `/indivisuals/verify` as a non-admin user — OTP verification flow completes correctly; no regression.
2. Log in as an ADMIN user, navigate to `/admin/cards` — expected: page loads with the "Card heading" text field visible between the theme selector and the Generate button.
3. Leave the "Card heading" field blank and generate a 2-card batch — expected: zip download succeeds; `heading` query parameter is absent from the request URL.
4. Enter `TEST HEADING` in the "Card heading" field and generate a 2-card batch — expected: zip download succeeds; request URL contains `heading=TEST+HEADING` (or `heading=TEST%20HEADING`).
5. Enter 17+ characters in the heading field — expected: input stops accepting characters at 16 (maxlength enforced by the browser); no validation error message shown.
6. Navigate to `/[role]/dashboard` as ADMIN — expected: "QR Tip Cards" dashboard tile and recon-dashboard header link present; no regression from v1.27.0.
7. Load the app as a non-ADMIN user and attempt to navigate to `/admin/cards` directly — expected: `AdminRoleGuard` redirects the user; card heading field is never shown.

### Post-deployment monitoring

- 15 min: Confirm `/admin/cards` loads in production for an ADMIN user; card heading field is visible and accepts input.
- 15 min: Generate a test batch with a non-blank heading; confirm the zip downloads without error.
- 1 hour: No increase in error reports from admin users on the QR card page.
- 24 hours: Growth & Analytics to confirm no anomaly in admin usage patterns.

### Gate citations

- Feature Brief: Lindani Masinga — direct authorization 2026-12-10 ("Yes, add heading") with PO addendum; PO-APPROVED 2026-12-10 (REQ-01 through REQ-12 confirmed).
- Code Review: PASS — iZinga Code Reviewer, 2026-12-10 (932/932 tests, `ng build` dev and prod both exit 0, no required fixes, commit 0584e2d).
- UI/UX Test: PASS — hands-on UI test 2026-12-10 (signed in as ADMIN via WhatsApp OTP against ijudi-api develop on uat profile); all test steps passed — recorded at https://github.com/lindanimasinga/izinga-onboarding/pull/76#issuecomment-7595629613.
- Design Review: APPROVED WITH MINOR NOTES — iZinga Design System, 2026-12-10; no required fixes; two post-release backlog notes raised (see above).

**Approved by:** Lindani Masinga — 2026-12-10

---

## [1.27.0] — 2026-12-10

**Release type:** Feature Release (P2 — new admin capability + security fix)

**Summary:** Sends the Firebase Bearer token when linking a QR tip card and surfaces link failures to the driver (SEC-LC-01, PR #74); adds a new ADMIN-only `/admin/cards` page that generates QR tip card batches as a zip download, with a dashboard tile and recon-dashboard header link, plus design-review fixes including a global `.form-control:focus` override for dark-theme inputs (PR #75).

### Changes

- [FIX] SEC-LC-01 (PR #74, commits 7bcbd1b, f966392): `linkCard()` in `IzingaOrderManagementService` now attaches a Firebase Bearer `Authorization` header (matching the pattern established in BREACH-2026-002 for `updateCustomer()` and `deleteUser()`), and trims and upper-cases the card code before dispatch. `UserUpdateComponent.linkCard()` now returns an `Observable`, and the profile form awaits the result before navigating. On link failure (any HTTP error), a `cardLinkErrorMessage` is set and navigation is blocked so the driver can correct the code and retry. HTTP 400 with the "Code already linked" body surfaces the specific "already linked to another account" message; all other errors show a generic "profile was saved, couldn't link" message. Whitespace-only card codes are treated as "no card entered". On the register path, a successful `registerCustomer()` followed by a failed `linkCard()` leaves `userExist = true`, routing a retry to `updateCustomer()` (PATCH with Firebase JWT) instead of creating a duplicate profile. 11 new Jasmine tests added: 4 service tests (header, uppercasing, token-error propagation, HTTP 400 propagation) and 7 component tests (success/failure paths for both `createCustomer` and `updateCustomer`, and the no-card bypass).
- [NEW] QR tip card generator (PR #75, commits 85344b7, ec588a3): new ADMIN-only page `/admin/cards` guarded by `AdminRoleGuard`. Admins choose batch size (1–100) and theme (LIGHT/DARK), call `GET /generateQRCodes` via `QrCardService` with Firebase Bearer auth and `responseType: blob`, and receive a zip download of card images. A QR Tip Cards tile added to the admin section of `DashboardComponent`. A "QR Tip Cards" link added to the recon-dashboard header.
- [IMPROVED] Global `.form-control:focus` override in `src/styles.css` (F-02, part of PR #75): overrides Bootstrap 4's `background: #fff` reset so dark-theme inputs do not bleach white on focus — applies app-wide.
- [IMPROVED] QR card page design fixes (PR #75 commit ec588a3): back-link styling corrected (F-01) so links inherit `var(--text-color)` and are not full-width on mobile; error text uses a 3px `var(--btn-red-color)` left border instead of red text, meeting WCAG AA 4.5:1 contrast in both themes (F-03); outer container uses `izinga-form-container` to cap the form at 960 px centred (N-01).

### Known caveats (accepted, not blocking)

1. **QR page LIGHT theme has no effect**: the `theme` parameter is sent to the backend but `GET /generateQRCodes` ignores it until `feature/qr-card-theme` ships in `ijudi-api`. Both LIGHT and DARK selections currently produce the same card images. This is a known, accepted limitation.
2. **`/generateQRCodes` is public server-side**: the endpoint has no server-side auth guard until `ijudi-api` `feature/qr-card-theme` ships. The route is ADMIN-only on the frontend (`AdminRoleGuard`). Lindani has accepted this risk.
3. **No audit log for card generation**: Lindani explicitly declined an audit log for `/admin/cards` on 2026-12-10. The only gate is the ADMIN role guard.

### Known issues carried forward (not part of this release)

1. Firebase async auth-restore race: `firebase.service.ts:154` reads `auth.currentUser` synchronously while Firebase Auth restores its session from IndexedDB — an admin landing on a deep link during that window gets bounced to `/business/verify`. Needs its own ticket.
2. UAT environment gap: every store in the UAT admin test account routes to `/business/tier-select/{storeId}` instead of store management. Separate gap.
3. Minor code duplication: `new HttpHeaders({...this.headers, Authorization: ...})` is constructed in multiple methods in `izinga-order-management.service.ts`; a `buildAuthHeaders(token)` helper would converge them. Non-blocking.
4. `ijudi-api` UAT returns HTTP 500 "Access Denied" for unauthenticated admin calls where prod returns 401 — Spring Security exception-handler config divergence, separate repo/ticket.

### Breaking changes

None. Pure frontend change. No API contract, routing, data model, Firebase schema, JWT, or MCP tool changes. The linkCode authorization header is additive and confirmed safe for production (`OPTIONS https://api.izinga.co.za/linkCode` already allows the `authorization` header).

### Deployment sequence

`izinga-onboarding` web deploy — standalone. This release MUST ship before the `ijudi-api` `bugfix/sec-linkcode-auth` backend fix (which enforces the token server-side). Shipping onboarding first is safe because the backend currently ignores the token; it will start enforcing it only after the backend fix ships.

### Rollback steps

1. Firebase Hosting: `firebase hosting:rollback --project ijudi-d19bd` (or select release v1.26.0 in the Firebase Hosting console history for target `onboarding-izinga`).
2. Pure frontend deploy — no database migration, no API contract change. Rolling back to v1.26.0 is safe independently and restores the pre-SEC-LC-01 behaviour (no Bearer token on linkCode, no link-failure error display, no QR card generator page).

### Smoke test plan

1. Navigate to `/indivisuals/verify` — OTP verification flow completes correctly; no regression to phone input or SMS OTP.
2. Navigate to `/indivisuals/user`, complete a profile, enter a valid card code — expected: `linkCard()` sends a Firebase `Authorization` header; on success the form navigates normally.
3. On the driver profile page enter an invalid card code — expected: form stays on the page and shows the "Card not linked." error message; navigation is blocked.
4. Log in as an ADMIN user, navigate to `/[role]/dashboard` — expected: "QR Tip Cards" dashboard tile is present in the admin section and links to `/admin/cards`.
5. Navigate to `/admin/cards` — expected: page loads with batch-size selector, theme toggle, and Generate button; a non-admin user hitting this route is redirected by `AdminRoleGuard`.
6. On `/admin/cards` generate a 2-card batch — expected: a zip file is downloaded containing QR card images; no console errors.
7. Navigate to `/[role]/recon-dashboard` — expected: a "QR Tip Cards" link in the page header is present and routes to `/admin/cards`.

### Post-deployment monitoring

- 15 min: Confirm `/indivisuals/verify` loads in production; OTP flow completes end-to-end for a test number.
- 15 min: Confirm `/admin/cards` route is reachable for an ADMIN user and returns a valid zip on a 1-card generation.
- 1 hour: No increase in support queries from drivers about card linking.
- 24 hours: Growth & Analytics to confirm no anomaly in driver onboarding completions or OTP verification failure rate.

### Gate citations

- PO Feature Brief: approved for both PRs
- SA and Security ruling: obtained for SEC-LC-01
- Code Review #74: PASS (878/878 tests, dev + prod builds clean)
- Code Review #75 (85344b7): PASS (904/904 tests, dev + prod builds clean)
- Code Review #75 fix delta (ec588a3): PASS
- Hands-on UI test: 2026-12-10 against local backend on `uat` profile; link-card success + already-linked error; QR card page all states at 375/768/1280 in both themes incl. real zip download; dashboard tile and recon link — PASS
- Designer review (iZinga Design System): QR card page APPROVED WITH MINOR NOTES (only open note is post-release polish); link-card error message APPROVED
- Release authorisation: Lindani Masinga direct instruction 2026-12-10: "once done do ui test and ask designer to review. if happy release" — UI test PASS, Designer review PASS, release authorised

**Approved by:** Lindani Masinga — 2026-12-10

---

## [1.26.0] — 2026-12-07

**Release type:** Patch Release (P1 — intentional revert of prior security/UX hardening per co-founder instruction)

**Summary:** Restores the hidden triple-tap SMS-fallback gesture on the "Registration" heading in the phone-verification screen (PV-7-REVERT, PR #73), deliberately reversing the PV-7 removal that shipped in v1.24.0 on Lindani Masinga's explicit instruction.

### Changes

- [REVERT] PV-7-REVERT (PR #73): Restores `onHeadingTap()`, `_headingTapCount`, and `_headingTapTimer` in `PhoneVerificationComponent`. Three taps on the "Registration" `<h3>` heading within a debounce window set `loginMethod = 'sms'`, re-enabling the hidden SMS fallback gesture. This deliberately reverses the [SECURITY] PV-7 removal shipped in v1.24.0, which had removed the gesture on accessibility/discoverability grounds. Restoration is per Lindani Masinga's explicit instruction.
- [TEST] Triple-tap gesture `describe` block restored in `phone-verification.component.spec.ts`, covering single-tap no-op, second-tap no-op, third-tap trigger, and timer-reset-on-miss cases.

### Advisory notice

The hidden-gesture discoverability and keyboard-reachability concern raised during the 2026-11-27 UX review (PV-7) is recorded as **ACCEPTED / ADVISORY** — it is not blocking this release. The gesture is intentionally undiscoverable and is not keyboard-reachable; this is a known, accepted trade-off per co-founder direction.

### Known issues carried forward (not part of this release)

1. Firebase async auth-restore race: `firebase.service.ts:154` reads `auth.currentUser` synchronously while Firebase Auth restores its session from IndexedDB — an admin landing on a deep link during that window gets bounced to `/business/verify`. Needs its own ticket.
2. UAT environment gap: every store in the UAT admin test account routes to `/business/tier-select/{storeId}` instead of store management, blocking AC-03 from UI-level live verification. Separate gap, not a regression.
3. Minor code duplication: `new HttpHeaders({...this.headers, Authorization: ...})` is now constructed in 5 methods in `izinga-order-management.service.ts`; a `buildAuthHeaders(token)` helper would converge them. Non-blocking.
4. ijudi-api UAT returns HTTP 500 "Access Denied" for unauthenticated admin calls where prod returns 401 — Spring Security exception-handler config divergence, separate repo/ticket.

### Breaking changes

None. Pure frontend change. No API contract, routing, data model, Firebase schema, JWT, or MCP tool changes.

### Deployment sequence

`izinga-onboarding` web deploy — standalone. No backend dependency.

### Rollback steps

1. Firebase Hosting: `firebase hosting:rollback --project ijudi-d19bd` (or select release v1.25.0 in the Firebase Hosting console history for target `onboarding-izinga`).
2. Pure frontend deploy — no database migration, no API contract change. Rolling back to v1.25.0 is safe independently and restores the PV-7 state (gesture removed).

### Smoke test plan

1. Navigate to `/indivisuals/verify` — expected: "Registration" heading is present and clicking it three times in rapid succession sets the SMS fallback (no visible UI change, verify via DevTools or observe `loginMethod` state if console logging is active).
2. Complete a normal OTP verification flow from `/indivisuals/verify` — expected: phone input, OTP request, and code confirmation all work correctly; triple-tap gesture does not interfere with the standard flow.
3. Navigate to `/business/verify` — expected: same heading is present; triple-tap gesture behaves identically.
4. Log in as Admin and open `/indivisuals/pending-approvals` — expected: pending approvals list loads, approve action succeeds; BREACH-2026-002 auth-header fixes from v1.25.0 are intact.
5. Run `npx ng test --watch=false --browsers=ChromeHeadless` — expected: 863/863 PASS, including the restored triple-tap describe block.

### Post-deployment monitoring

- 15 min: Confirm `/indivisuals/verify` loads in production; OTP flow completes end-to-end for a test number.
- 1 hour: No increase in support queries from drivers or stores about the verification screen.
- 24 hours: Growth & Analytics to confirm no anomaly in driver onboarding completions or OTP verification failure rate.

### Gate citations

- PV-7-REVERT Code Review: PASS
- QA: live-verified on `bugfix/pv-7-revert`; 863/863 unit tests green; dev build clean
- Lindani Masinga direct release authorization: 2026-12-07 (direct response "release" to explicit release-or-hold question)

**Approved by:** Lindani Masinga — 2026-12-07

---

## [1.25.0] — 2026-12-07

**Release type:** Patch Release (P1 — security fix + UX improvements)

**Summary:** Restores admin functionality broken by ijudi-api v1.19.0's auth enforcement (BREACH-2026-002) by attaching a Firebase Bearer token to three admin service calls, and ships recon-dashboard UI-001 P0/P1/P2 UX improvements.

### Changes

- [FIX] BREACH-2026-002 (AC-01): `getPendingApprovals()` now attaches a Firebase Bearer token via `getFirebaseIdToken()` + `switchMap` (ADR-018 pattern), restoring `GET /user/pending-approvals` for all Admin users. Live-verified against production backend: JWT parsed, role=Admin confirmed, 6 pending approvals returned successfully.
- [FIX] BREACH-2026-002 (AC-02): `updateCustomer()` now attaches a Firebase Bearer token before `PATCH /user/:id`, restoring Approve Profile for all Admin users. Live-verified: JWT parsed, PATCH succeeded, "User updated" response confirmed.
- [FIX] BREACH-2026-002 (AC-03): `deleteUser()` now attaches a Firebase Bearer token before `DELETE /user/:id`, restoring Team Messengers delete and Store Messengers delete. Verified by identical ADR-018 code transformation and unit test coverage (FIX-03); UI live-verification deferred due to a UAT environment gap (see known issues).
- [NEW] Recon Dashboard UI-001 (P0): CSV trigger buttons renamed to "Download CSV & Advance to Processing" with btn-csv-warning warning style.
- [NEW] Recon Dashboard UI-001 (P0): PENDING payout count added to CSV confirmation modal body via `getPendingCsvCount()`.
- [NEW] Recon Dashboard UI-001 (P0): Persistent processing-stage warning banner added above each recipient table ("Any recipient left unchecked will revert to PENDING…").
- [NEW] Recon Dashboard UI-001 (P0): Submit Results confirmation modal gated by `pendingSubmitType`/`pendingSubmitPayouts`; shows paid vs reverting counts before calling patch service. Paid checkboxes wrapped in `paid-checkbox-label` for 44×44px min touch target.
- [IMPROVED] Recon Dashboard UI-001 (P1): R0.00 rows muted (opacity 0.45), Paid checkbox disabled; `markAllPayments` skips zero-amount rows via `isZeroAmount()`.
- [IMPROVED] Recon Dashboard UI-001 (P1): "Name missing" badge for blank or placeholder `toName` (`isMissingName`).
- [IMPROVED] Recon Dashboard UI-001 (P1): Bank sub-label shows "eWallet" for SA mobile number pattern, else "Account no." (`isEwallet`).
- [IMPROVED] Recon Dashboard UI-001 (P1): Status badges prefixed with text symbol for WCAG 1.4.1 colour-independence ("— PENDING", "> PROCESSING", "✓ COMPLETED").
- [IMPROVED] Recon Dashboard UI-001 (P2): Live "{{checkedCount}} of {{actionableCount}} marked Paid" counter next to Submit Results button.
- [IMPROVED] Recon Dashboard UI-001 (P2): Section expand/collapse toggle enlarged to 44×44px touch target with `aria-label`.
- [TEST] FIX-01/02/03: Unit tests added for `updateCustomer`, `deleteUser`, and `getPendingApprovals` confirming Authorization header is present in all three calls; test fails if header is removed.

### Known issues carried forward (not part of this release)

1. Firebase async auth-restore race: `firebase.service.ts:154` reads `auth.currentUser` synchronously while Firebase Auth restores its session from IndexedDB — an admin landing on a deep link during that window gets bounced to `/business/verify`. Needs its own ticket.
2. UAT environment gap: every store in the UAT admin test account routes to `/business/tier-select/{storeId}` instead of store management, blocking AC-03 from UI-level live verification. Separate gap, not a regression.
3. Minor code duplication: `new HttpHeaders({...this.headers, Authorization: ...})` is now constructed in 5 methods in `izinga-order-management.service.ts`; a `buildAuthHeaders(token)` helper would converge them. Non-blocking.
4. ijudi-api UAT returns HTTP 500 "Access Denied" for unauthenticated admin calls where prod returns 401 — Spring Security exception-handler config divergence, separate repo/ticket.

### Breaking changes

None. Pure auth-header addition + frontend-only UX changes. No API contract, routing, data model, Firebase schema, JWT, or MCP tool changes.

### Deployment sequence

`izinga-onboarding` web deploy — standalone. ijudi-api v1.19.0 is already live in production (deployed 2026-12-04).

### Rollback steps

1. Firebase Hosting: `firebase hosting:rollback --project ijudi-d19bd` (or select release v1.24.0 in the Firebase Hosting console history for target `onboarding-izinga`).
2. Pure frontend deploy — no database migration, no API contract change. Rolling back to v1.24.0 is safe independently.
3. Note: rolling back to v1.24.0 restores the broken pre-BREACH-2026-002-fix state (admin flows return 401/403 from the backend). Keep the backend at ijudi-api v1.19.0; only roll back the frontend if the new release itself introduces a regression beyond the auth fix.

### Smoke test plan

1. Log in as an Admin user and navigate to `/indivisuals/pending-approvals` — expected: pending approvals list loads without 401/403 error; at least one applicant is visible (or empty-state message if none pending).
2. Select a pending applicant and click Approve — expected: approval succeeds, user is removed from the pending list, no console auth error.
3. Navigate to Team Messengers or Store Messengers as Admin and attempt to delete a messenger — expected: delete request succeeds without 401/403 (AC-03; verify via browser DevTools Network tab if the UAT environment store-access gap blocks full UI flow).
4. Open the Recon Dashboard as Admin — expected: Submit Results modal appears with paid vs reverting counts when triggered; R0.00 rows are muted; status badges show text symbols ("— PENDING", "✓ COMPLETED").
5. Download a CSV on the Recon Dashboard — expected: button reads "Download CSV & Advance to Processing"; confirmation modal shows PENDING count before confirming.
6. Run `npx ng test --watch=false --browsers=ChromeHeadless` — expected: 859/859 PASS.

### Post-deployment monitoring

- 15 min: Confirm `/indivisuals/pending-approvals` loads in production for an Admin user; verify one approve action succeeds end-to-end.
- 1 hour: No increase in support queries from admin users about access denied or broken approval flows.
- 24 hours: Growth & Analytics to confirm no anomaly in admin approval throughput or driver onboarding completions.

### Gate citations

- BREACH-2026-002 Code Review: PASS (iZinga Code Reviewer — independent `git diff` confirmation of ADR-018 pattern on all three methods, unit test coverage reviewed)
- QA Gate 1 (bugfix): AC-01 live-verified with wire-level backend log evidence; AC-02 live-verified; AC-03 verified by code transformation + unit test coverage (UI-level deferred, accepted by Lindani)
- QA Gate 2 regression (Release Manager): 859/859 PASS on develop — 2026-12-07
- Dev build (Gate 2): CLEAN — pre-existing budget/CommonJS warnings only — 2026-12-07
- Lindani Masinga direct release authorization: 2026-12-07 ("proceed to release and deploy")

**Approved by:** Lindani Masinga — 2026-12-07

---

## [1.24.0] — 2026-12-03

**Release type:** Feature (P2 — UX improvement batch)

**Summary:** Applies 29 UX review findings across the verify, user-update, welcome, dashboard, pending-approvals, and user-management screens — improving accessibility, mobile input handling, dark-theme compatibility, and visual consistency; also removes the low-severity `onHeadingTap` triple-tap auto-fill hook from the public verify page (PV-7, security hardening).

### Changes

- [IMPROVED] PV-1: phone input upgraded with `type="tel"`, `inputmode="tel"`, and `autocomplete="tel"` for correct mobile keyboard and autofill behaviour on the verify screen.
- [IMPROVED] PV-2: OTP input upgraded with `inputmode="numeric"` and `autocomplete="one-time-code"` for correct numeric keyboard and system autofill on all platforms.
- [IMPROVED] PV-3: replaced `alert-warning` class with `iz-notice--review` on the OTP guidance banner for dark-theme compatibility.
- [IMPROVED] PV-4: resend-OTP affordance replaced non-keyboard-reachable `div`+`link` with a focusable `button` element.
- [IMPROVED] UU-1: `FixedBarService` acquire/release lifecycle added to `UserUpdateComponent` to prevent fixed-bar z-index conflicts during profile editing.
- [IMPROVED] UU-2: merged 9 occurrences of duplicate `class` attributes (mt-2 field-error) into single declarations.
- [IMPROVED] UU-3: payment option label renamed from "Cash" to "eWallet" to reflect actual payout mechanism accurately.
- [IMPROVED] UU-4: first/last name fields moved above service-type select to match natural user expectation and reduce cognitive load.
- [IMPROVED] UU-5/UU-7: `inputmode="numeric"` added to account-number field; `type="tel"` added to cellphone field for consistent mobile keyboard handling.
- [IMPROVED] I-1/I-2: `WelcomeIndivisualsComponent` gains responsive card layout and `FixedBarService` acquire/release.
- [IMPROVED] B-2: `WelcomeBusinessComponent` gains `FixedBarService` acquire/release to match individual welcome parity.
- [IMPROVED] W-1: fallback navigation link added for drivers/individuals on the shop welcome screen when no store context is present.
- [IMPROVED] D-1/D-2: `aria-hidden="true"` added to decorative emoji icons in the dashboard; availability toggle top margin reduced for tighter layout.
- [IMPROVED] PA-2/PA-3: fade scroll indicator added to tab-overflow containers; green all-clear checkmark rendered on the criminal-checks tab when no outstanding checks are pending.
- [IMPROVED] UM-1 through UM-8: user-management screen UX fixes — input alignment, label clarity, error state visibility, and scroll behaviour across the admin user-management flow.
- [FIX] UM-3 (follow-up): residual `alert-danger` class on the map-tab error state replaced with `iz-notice` to close the last dark-theme inconsistency in the pending-approvals/user-management section.
- [SECURITY] PV-7: removed the `onHeadingTap()` triple-tap handler from the public Registration heading on the verify page. The handler auto-filled credentials from `localStorage` — a low-severity debug hook left in production. Replaced with direct `loginMethod = 'sms'` assignment where the method assignment was actually needed. No change to user-visible behaviour.
- [TEST] ONB-UX-02: Gate 1 unit tests added covering the PV-*, UU-*, and PA-* fix areas, bringing the suite to 812 specs.

### Breaking changes

None. All changes are frontend-only. No API contract, routing, data model, Firebase schema, JWT, or MCP tool changes.

### Deployment sequence

`izinga-onboarding` web deploy — standalone. No backend dependency.

### Rollback steps

1. Firebase Hosting: `firebase hosting:rollback --project ijudi-d19bd` (or select release v1.23.0 in the Firebase Hosting console history for target `onboarding-izinga`).
2. Pure frontend deploy — no database migration, no API contract change. Rolling back to v1.23.0 is safe independently.

### Smoke test plan

1. Open `/indivisuals/verify` on a mobile device (or Chrome DevTools mobile emulation) — expected: phone input shows telephone keyboard; OTP input shows numeric keyboard; resend link is reachable via keyboard tab.
2. Complete profile update on `/indivisuals/user` — expected: first/last name fields appear above service type; account-number field triggers numeric keyboard; payment option label reads "eWallet" not "Cash".
3. Navigate to `/business` and `/indivisuals` welcome screens — expected: cards are responsive; fixed bar does not clip content; layout matches design spec.
4. Log in as admin and open `/indivisuals/pending-approvals` criminal-checks tab with no outstanding checks — expected: all-clear checkmark is shown; tab content scrolls with a fade indicator on overflow.
5. Open `/indivisuals/dashboard` — expected: availability toggle top margin is correct; emoji icons in screen-reader mode do not announce decorative characters.
6. Run `npx ng test --watch=false --browsers=ChromeHeadless` — expected: 812/812 PASS.

### Post-deployment monitoring

- 15 min: Confirm `/indivisuals/verify` loads and OTP flow completes in production; dashboard renders without layout regression.
- 1 hour: No increase in support queries about verify, profile, or admin screens.
- 24 hours: Growth & Analytics to confirm no anomaly in driver onboarding completions or admin approval throughput.

### Gate citations

- Feature Brief: Issue #70, PO-approved; PR #71 merged to develop
- Code Review: PASS (iZinga Code Reviewer)
- QA Gate 1: 812/812 PASS on feature/onboarding-ux-review-fixes
- Lindani Masinga direct release authorization: 2026-12-03 ("Release now")
- Dev build (Gate 2): CLEAN — pre-existing budget/CommonJS warnings only — 2026-12-03
- Prod build (Gate 2): CLEAN — pre-existing budget/CommonJS/NG8107 warnings only — 2026-12-03
- QA Gate 2 regression: 812/812 PASS on release/1.24.0 — 2026-12-03 (Release Manager)

**Approved by:** Lindani Masinga — 2026-12-03

---

## [1.23.0] — 2026-11-16

**Release type:** Feature (P2 — new functionality)

**Summary:** Adds a missing-fields count badge to the Pending Approvals admin list so reviewers can see at a glance how many required fields each applicant is still missing, without opening each record individually.

### Changes

- [NEW] `PendingApprovalsComponent` — each row in the pending-approvals user list now displays a count badge (e.g. "3 missing") when the applicant has unfilled mandatory fields. The count is computed by comparing `user.tag` values against the `mandatoryFields` list from `UserConfig` for the user's `description` (service type). Badge is suppressed (renders nothing) when all fields are present or the user has no service config match — zero regression risk for already-complete profiles. Implements ONB-68.

### Breaking changes

None. All changes are frontend-only. No API contract, routing, data model, Firebase schema, or JWT changes.

### Deployment sequence

`izinga-onboarding` web deploy — standalone. No backend dependency.

### Rollback steps

1. Firebase Hosting: `firebase hosting:rollback --project ijudi-d19bd` (or select release v1.22.0 in the Firebase Hosting console history for target `onboarding-izinga`).
2. Pure frontend deploy — no database migration, no API contract change. Rolling back to v1.22.0 is safe independently.

### Smoke test plan

1. Log in as admin and open `/indivisuals/pending-approvals` with at least one applicant that has missing mandatory fields — expected: a count badge (e.g. "2 missing") appears on that row in the pending-approvals list.
2. Open an applicant record that has all mandatory fields filled — expected: no count badge is shown on that row.
3. Select a user from the list — expected: the detail panel loads correctly and the approval bar activates; list scrolls independently and row badges remain visible during scroll.
4. Resize browser to mobile width (≤ 768 px) — expected: count badges remain legible and do not overflow their row container.
5. Navigate away from and back to Pending Approvals — expected: page loads correctly, badges render consistently with no layout regressions from v1.22.0.
6. Run `ng test --watch=false --browsers=ChromeHeadless` — expected: 798/798 PASS.

### Post-deployment monitoring

- 15 min: Confirm Pending Approvals list loads and count badges render for incomplete applicant profiles in production.
- 1 hour: No increase in admin support queries about the Pending Approvals page.
- 24 hours: Growth & Analytics to confirm no anomaly in admin approval throughput.

### Gate citations

- Feature Brief: Issue #68, PO-approved; Lindani Masinga direct release authorization 2026-11-16
- Code Review: PASS (iZinga Code Reviewer)
- QA Gate 2 regression: 798/798 PASS on `release/1.23.0`, 2026-11-16 (Release Manager)
- Dev build (Gate 2): CLEAN — pre-existing budget warnings only — 2026-11-16
- Prod build (Gate 2): CLEAN — pre-existing budget warnings only — 2026-11-16
- QA note: live-verify performed against synthetic ADMIN localStorage session (Firebase OTP not available to agent); production OTP login path unchanged from v1.22.0

**Approved by:** Lindani Masinga — 2026-11-16

---

## [1.22.0] — 2026-10-12

**Release type:** Feature (P2 — new functionality)

**Summary:** INVITE-DRV-01 — store owners and messenger-admins can now invite drivers to join by mobile number via the real ADR-018 backend API, with a new public deep-link landing page for drivers to accept or reject.

### Changes

- [NEW] `StoreInviteComponent` at public route `/indivisuals/store-invite?code={code}` (no auth guard) — 7 states (loading, not-found, already-responded, expired, pending-with-accept-reject, accepted, rejected). Calls `GET /invite/{code}` unauthenticated, routes accept/reject to the correct backend endpoint family based on the invite's `contextType` (STORE vs MESSENGER_ADMIN).
- [NEW] `PhoneVerificationComponent` gains `returnUrl` query-param support so an unauthenticated driver clicking Accept/Reject is sent through login and back to the invite page. Guarded against open-redirect — only same-origin relative paths (`startsWith('/')`) are honoured.
- [CHANGED] `StoreMessengersComponent` and `TeamMessengersComponent` — replaced the old two-phase "Check & Add / Create Driver" forms (which bypassed the backend invite API entirely, writing driver profiles directly and skipping the WhatsApp notification) with a single "Invite Driver" form calling the real `POST /store/{storeId}/invite` / `POST /messenger-admin/{adminId}/invite` endpoints, surfacing all 5 invite outcomes.

### Breaking changes

None. New component and route are additive. The store-messengers/team-messengers form replacement changes the UI flow but not any public API contract this app exposes.

### Deployment sequence

1. Requires ijudi-api v1.15.0 (ADR-018 backend) to already be live — this release's invite forms and landing page call endpoints that only exist from that release onward.
2. izinga-onboarding (this release) follows.

### Rollback steps

1. Redeploy the v1.21.1 artifact. No data migration rollback required — the new `StoreDriverInvitation` records on the backend are harmless if this frontend is rolled back; store admins simply lose the invite UI until redeployed.

### Smoke test plan

1. As a store owner, open Store Dashboard → a store → Store Drivers → Invite Driver, submit a mobile number — verify the outcome message matches the backend response (created/already-linked/invited/conflict).
2. Open `/indivisuals/store-invite?code=<real-code>` logged out — verify the invite details render with no login required.
3. Click Accept while logged out — verify redirect to `/indivisuals/verify?returnUrl=...` and return to the same invite page after OTP login.
4. Accept as the matching driver — verify the Accepted state renders.
5. Open the same link as a different authenticated user — verify the phone-mismatch message.

### Gate citations

- Feature Brief: INVITE-DRV-01 — approved by Lindani Masinga
- Code Review: PASS, approved for deploy — iZinga Code Reviewer, 2026-10-12
- QA Gate: 780 tests, 0 failures, Angular suite, 2026-10-12
- Manual live verification: full end-to-end flow confirmed working, including the live `driver_store_invite` WhatsApp template — Lindani Masinga + Claude, 2026-10-12

---

## [1.21.1] — 2026-10-10

**Release type:** Patch (P1) — single UI/UX bugfix, no new features

**Summary:** Fixes the Pending Approvals admin page sidebar user list scrolling unboundedly — the list now scrolls independently within a bounded region, keeping the page header, tab strip, and fixed-bottom approval bar stationary at all times.

### Changes

- [FIX] `bugfix/pending-approvals-list-scroll` — Pending Approvals sidebar user list no longer causes the whole page to scroll. Applied `flex-column` + `max-height: calc(100vh - 270px)` on the panel and `flex:1; min-height:0; overflow-y:auto` on the scroll child, mirroring the existing `chat-sessions.component` production pattern. Mobile momentum scroll (`-webkit-overflow-scrolling: touch`) and `overscroll-behavior: contain` added for parity with the chat-sessions pattern. Pure CSS/HTML change — no TypeScript logic, no API, no backend changes.

### Breaking changes

None. Pure frontend CSS/HTML fix. No API contract, routing, data model, Firebase schema, or JWT changes.

### Deployment sequence

`izinga-onboarding` web deploy — standalone. No backend dependency.

### Rollback steps

1. Firebase Hosting: `firebase hosting:rollback --project izinga-onboarding-prod` (or select release v1.21.0 in Firebase Hosting console history).
2. Pure frontend deploy — no database migration, no API contract change. Rolling back to v1.21.0 is safe independently.

### Smoke test plan

1. Log in as an admin and open the Pending Approvals page with 10+ pending users — expected: user list scrolls independently, page header and tab strip remain fixed at the top.
2. Scroll the user list to the bottom — expected: the fixed-bottom approval bar remains visible and does not scroll away.
3. Select a user from the list — expected: detail panel updates on the right; approval bar activates; list scroll position is preserved.
4. Resize browser to mobile width (≤ 768px) — expected: list scrolls with momentum, no rubber-banding past the list boundaries.
5. Navigate away and back to Pending Approvals — expected: page loads correctly with no layout regressions.
6. Run `ng test --watch=false --browsers=ChromeHeadless` — expected: 755/755 PASS.

### Post-deployment monitoring

- 15 min: Confirm Pending Approvals page loads and list scrolls correctly in production.
- 1 hour: No admin support queries about the Pending Approvals layout.
- 24 hours: Growth & Analytics to confirm no anomaly in admin approval throughput.

### Gate citations

- Code Review: PASS (diff verified against `chat-sessions.component` production pattern, 2026-10-10)
- QA Gate 2 regression: 755/755 PASS on `release/1.21.1`, 2026-10-10

**Approved by:** Lindani Masinga — 2026-10-10

---

## [1.21.0] — 2026-10-10

**Release type:** Feature (P2) — new ambassador dashboard capability + 4 bugfixes

**Summary:** Introduces tiered commission display on the ambassador dashboard (ADR-019: vehicle-type badge + per-vehicle-type commission amount on My Drivers and My Payouts), syncs Ambassador ICA clause 4 to the tiered rate table, and fixes EWALLET admin approval autofill, stale flat-rate dashboard copy, and the welcome-page premium tier pricing display.

### Changes

- [NEW] `feature/ambassador-tiered-commission-dashboard` (ADR-019) — My Drivers and My Payouts now show a vehicle-type badge and the per-driver commission amount (Bike R50 / Car R60 / Bakkie & Truck R70). Additive/null-safe — works regardless of backend deploy ordering.
- [FIX] `bugfix/ambassador-ica-tiered-commission-sync` — Ambassador ICA click-wrap text (clauses 4.1 and 4.5) now reflects the tiered commission table. `AMBASSADOR_ICA_VERSION` remains `v3` (correction to in-progress version; no ambassadors have accepted it yet).
- [FIX] `bugfix/ambassador-r70-dashboard-copy-sync` — removed stale "R70" flat-rate description from the main dashboard My Payouts card copy.
- [FIX] `bugfix/ewallet-pending-approval-autofill` — `selectUser()` now autofills `bank.accountId` and `bank.phone` from `mobileNumber` when empty and `bank.type === 'EWALLET'`, resolving admins being unable to approve pending EWALLET users (backend requires `bank.phone` non-blank).
- [FIX] `bugfix/welcome-tier-coming-soon` — unauthenticated welcome page Premium Tier 1/2 pricing (R800/R3,000) replaced with "Coming Soon" text. Pricing is not yet finalised. The functional tier-selection flow and legal T&Cs are intentionally unchanged.

### Breaking changes

None. All changes are frontend-only. No API contract, routing, data model, Firebase schema, or JWT changes.

### Deployment sequence

`izinga-onboarding` web deploy — standalone. The companion `ijudi-api` ambassador-tiered-commission backend release is deploying in parallel; frontend changes are additive/null-safe regardless of ordering.

### Rollback steps

1. Firebase Hosting: `firebase hosting:rollback --project izinga-onboarding-prod` (or select release v1.20.1 in Firebase Hosting console history).
2. Pure frontend deploy — no database migration, no API contract change. Rolling back to v1.20.1 is safe independently of the backend.

### Smoke test plan

1. Log in as an ambassador and open My Drivers — expected: each driver row shows a vehicle-type badge (Bike / Car / Bakkie / Truck) and the corresponding commission amount (R50/R60/R70).
2. Open My Payouts — expected: same vehicle-type badge and commission amount displayed per payout row.
3. Open the Ambassador ICA click-wrap screen — expected: clause 4.1 and 4.5 reference the tiered rates (Bike R50, Car R60, Bakkie/Truck R70).
4. Log in as an admin, open a pending user with EWALLET bank account, and click approve — expected: `bank.phone` and `bank.accountId` autofill from `mobileNumber`; approval proceeds without a validation error.
5. Navigate to the unauthenticated welcome page and scroll to Premium Tier pricing — expected: "Coming Soon" text displayed instead of R800/R3,000 figures.
6. Run the full `ng test --watch=false` suite — expected: 755/755 PASS.

### Post-deployment monitoring

- 15 min: Confirm My Drivers and My Payouts load with vehicle-type badges in production.
- 1 hour: No admin approval failures for EWALLET account types; no spike in driver support queries.
- 24 hours: Growth & Analytics to confirm ambassador dashboard engagement is unchanged or improved; EWALLET approval queue clears normally.

### Gate citations

- Lindani Masinga — direct authorization, 2026-10-10
- Code Review: PASS on all 5 branches
- QA Gate 1: PASS per branch (744/744, 721/721, 755/755 across branches)
- QA Gate 2: see regression run below

**Approved by:** Lindani Masinga — 2026-10-10

---

## [1.20.1] — 2026-10-09

**Release type:** Patch (P1) — content/asset correction, no new features

**Summary:** Corrects the Ambassador Training Pack download in the post-ICA training screen from v1 to v2. v2 fixes the referral link hostname, softens an unverified approval-timeframe claim, and updates the ambassador support contact to hello@curiousoft.dev.

### Changes

- [FIX] `PostIcaTrainingComponent` — `pdfPath` getter now serves `assets/docs/ambassador-training-pack-v2.pdf` instead of v1. The v1 pack contained an incorrect referral link hostname (`onboarding.izinga.co.za` instead of `driver.izinga.co.za`), an unverified same-day approval claim, and a stale support email address. v2 corrects all three. v1 asset is retained in `src/assets/docs/` for audit history.
- [TEST] `post-ica-training.component.spec.ts` — TRAIN-02 assertion updated to expect the v2 filename.

### Breaking changes

None. Frontend-only asset swap. No API contract, routing, data model, or Firebase schema changes.

### Deployment sequence

`izinga-onboarding` only — standalone deploy. No backend or other frontend releases required.

### Rollback steps

1. Firebase Hosting: `firebase hosting:rollback --project izinga-onboarding-prod` (or select release v1.20.0 in the Firebase console Hosting history).
2. Pure frontend deploy — no database migration, no API contract change. Rolling back to v1.20.0 is safe independently. Ambassadors who downloaded the v1 pack between v1.20.0 and this release will have the corrected information available on next app load.

### Smoke test plan

1. Log in as an ambassador-referred driver and complete the ICA acceptance flow — expected: Post-ICA Training screen loads and the "Download Training Pack" / PDF link resolves to `ambassador-training-pack-v2.pdf` (verify in browser network tab or by opening the PDF and confirming the referral hostname reads `driver.izinga.co.za`).
2. Open the downloaded PDF — expected: referral link hostname is `driver.izinga.co.za` (not `onboarding.izinga.co.za`), approval timeframe language is softened (no "same day" guarantee), and support contact shows `hello@curiousoft.dev`.
3. Confirm the v1 asset is still served if directly requested at `/assets/docs/ambassador-training-pack-v1.pdf` — expected: 200 response (retained for audit history).
4. Navigate through the full post-ICA training screen in both light and dark theme — expected: no regressions in layout, button visibility, or navigation from the previous 1.20.0 release.
5. Run `ng test --watch=false` locally — expected: 721/721 PASS (spec TRAIN-02 now asserts v2 filename).

### Post-deployment monitoring

- 15 min: Confirm the PDF download link resolves to v2 in production.
- 1 hour: No spike in ambassador support queries related to incorrect training pack information.
- 24 hours: Growth & Analytics to confirm ambassador onboarding completion rate is unchanged from v1.20.0 baseline.

### Gate citations

- Feature Brief: Lindani Masinga — direct authorization ("send for release") 2026-10-09
- Code Review: PASS (reviewed on `bugfix/ambassador-training-pack-v2` branch before merge to develop)
- QA Gate 1: PASS 721/721 (full unscoped suite, verified before merge to develop)
- Dev build: CLEAN
- QA Gate 2: PASS — see QA run results below

**Approved by:** Lindani Masinga — 2026-10-09

---

## [1.20.0] — 2026-10-09

**Release type:** Patch (P1) — UI bug fixes and legal text correction, no new features

**Summary:** Fixes three live-QA-reported UI bugs in the ambassador onboarding flow, replaces 25 saturated rainbow inline-hex card colors on the `/indivisuals` welcome page with the app's token-based surface system, and syncs the in-app Ambassador ICA legal text to v3 (aligning clause 4 commission trigger with actual backend behavior and the Ambassador Training Pack).

### Changes

- [FIX] `IcaComponent` / `TermsConditionsComponent` (all 4 agreement variants: driver ICA, ambassador ICA, driver T&Cs, store-owner T&Cs) — fixed-bottom Accept button was not opaque while disabled, causing legal text below to bleed visually through the button chrome. Applied a solid token-backed background to the sticky-footer container so the button is fully opaque in both disabled and enabled states.
- [FIX] Post-ICA training screen — "Continue to Dashboard" button was invisible in dark theme due to a dark-text-on-dark-surface contrast failure. Button text and background now use token values that are legible in both themes. Confirmed via live Chrome end-to-end: full driver signup through an ambassador referral link, single OTP confirm, ICA accept, training step, dashboard arrival — all working.
- [FIX] OTP `ConfirmComponent` — double-submit bug: tapping Confirm rapidly after a successful OTP login triggered a second verification request, which returned "Invalid or expired code" (the code was already consumed) and displayed that error to the user despite a successful login having already completed. Fixed by disabling the Confirm button immediately on first submit and re-enabling only if a genuine error (non-success response) is returned.
- [FIX] `/indivisuals` welcome page — replaced 25 saturated rainbow inline hex colors (hardcoded on individual welcome cards) with the app's existing `.iz-card` / `.iz-icon-chip` tinted-surface token classes, matching the visual language of the main Dashboard and Ambassador Dashboard. The inline colors bypassed the dark-theme token system; each card now responds correctly to the user's theme. Flagged directly by Lindani Masinga as a theme-consistency bug.
- [UPDATED] Ambassador ICA legal text — bumped `AMBASSADOR_ICA_VERSION` from `'v2'` to `'v3'` in the app. The signed ICA v2 stated commission was earned only after a referred driver completed their first delivery; the Ambassador Training Pack and the actual backend behavior both fire commission on driver approval alone (no delivery required). The discrepancy was identified during a live audit and confirmed by co-founder ruling: the code is correct, the agreement text is what needed updating. Clause 4 has been revised in `ambassador-ica-v3.md` (drafted in the `izinga-legal` repo). Bumping the version constant forces re-acceptance from any ambassador who previously accepted v2, ensuring everyone is bound by the corrected terms. **Note:** this change deploys ahead of formal written sign-off from attorney Jason van der Merwe, per explicit co-founder instruction (Lindani Masinga). Jason will review the live production text in the app directly rather than a document draft first. This sequencing decision is recorded here for audit purposes.

### Breaking changes

None. No API contract, routing, data model, or Firebase schema changes. The ICA version bump forces re-acceptance UI for existing v2 ambassadors; this is intentional and does not break any backend contract.

### Rollback steps

1. Firebase Hosting: `firebase hosting:rollback --project izinga-onboarding-prod` (or select release v1.19.0 in the Firebase console Hosting history).
2. Pure frontend deploy — no database migration, no API contract change. Rolling back to v1.19.0 is safe independently.
3. If the ICA version bump needs to be reversed specifically: the `AMBASSADOR_ICA_VERSION` constant reverts to `'v2'` on rollback; ambassadors who re-accepted under v3 would need no further action (their acceptance is stored; a backend rollback would be a separate decision and is not required by this frontend rollback).

### Smoke test plan (post-deploy — minimum checks within 15 minutes)

1. Open the ambassador referral signup flow end-to-end — log in with a test driver, proceed through OTP confirm with a single tap — expected: no "Invalid or expired code" error; user lands on ICA acceptance screen.
2. Scroll through the ICA acceptance screen with the Accept button disabled — expected: button footer is fully opaque; no legal text bleeds through the button chrome. Repeat for all 4 agreement variants if possible.
3. Accept ICA as a new ambassador-referred driver — expected: "Continue to Dashboard" button visible and correctly styled in both light and dark theme on the post-ICA training screen.
4. Navigate to the `/indivisuals` welcome page — expected: welcome cards display in tinted-surface token colors, not saturated rainbow hex colors; cards respond correctly when switching between light and dark theme.
5. Log in as an existing ambassador who previously accepted ICA v2 — expected: re-acceptance prompt is shown (ICA v3 is presented for sign-off); accepting completes normally.

### Post-deployment monitoring

- 15 min: Confirm ambassador referral signup flow completes without OTP double-submit errors in backend logs.
- 1 hour: Check that ICA v3 re-acceptance is being triggered for existing v2 ambassadors (no unexpected fallback to dashboard without re-acceptance).
- 24 hours: Growth & Analytics to watch ambassador onboarding completion rate and any spike in OTP-related error reports.

### Gate citations

- Feature Brief: Lindani Masinga — direct authorization 2026-10-09 (this conversation)
- Code Review Gate 1 (bugfix/ambassador-flow-ui-issues): PASS WITH MINOR NOTES — no blocking items
- Code Review Gate 1 (bugfix/welcome-card-theme-consistency): PASS WITH MINOR NOTES — no blocking items
- Code Review Gate 1 (bugfix/ambassador-ica-v3-sync): PASS — no blocking items
- QA Gate 1 (bugfix/ambassador-flow-ui-issues): PASS 718/718
- QA Gate 1 (bugfix/welcome-card-theme-consistency): PASS 718/718
- QA Gate 1 (bugfix/ambassador-ica-v3-sync): PASS 721/721
- QA Gate 2 (release/1.20.0 full regression): PASS 721/721 — 2026-10-09 (Release Manager)
- Dev build (Gate 2): CLEAN — no errors, pre-existing budget warnings only — 2026-10-09

**Approved by:** Lindani Masinga — 2026-10-09

---

## [1.19.0] — 2026-10-08

**Release type:** Patch (P1) — production-incident bugfix, no new features

**Summary:** Fixes a production incident where existing users with legacy blank `imageUrl` fields were permanently stuck on the ICA/Terms & Conditions acceptance screen with a `400 "imageUrl is required"` error, caused by a new backend validation in ijudi-api interacting with stale profile data being round-tripped through the PATCH request.

### Changes

- [FIX] `TermsConditionsComponent.acceptTerms()` — introduced `buildSafePayload()` helper that strips a blank `imageUrl` from the user profile object before every PATCH request. The backend's `UserProfileService` (ijudi-api commit `3340ec49`) rejects any PATCH that sends `imageUrl: ""` with a `400 "imageUrl is required"` error. For users whose profiles predate the imageUrl requirement the field was `""` in local storage, and every ICA/T&Cs PATCH was round-tripping that blank value, triggering the 400 unconditionally. Stripping `imageUrl` when blank is absent or null causes the backend to treat it as "not changing this field", which is the correct semantic for users who have never set a profile photo.
- [FIX] `TermsConditionsComponent` — new `profileIncompleteError` boolean flag and `handleAcceptError()` / `isRequiredFieldError()` helpers to distinguish a `400 "is required"` error (missing required profile field) from all other PATCH failures. When a genuine required-field 400 does occur despite the `buildSafePayload()` strip (e.g. a user who is truly missing name, surname, or address), the template surfaces an explanatory "Complete Profile" CTA and `navigateToProfileUpdate()` routes them to the correct profile-update screen (`/business/user` or `/indivisuals/user` depending on context). Previously all PATCH errors showed only a generic "try again" message with no recovery path.
- [FIX] `DashboardComponent` — new `isProfileCompleteForTerms()` method added as a proactive gate. When the dashboard's post-login routing logic would send a user to the ICA/T&Cs acceptance screen, it now first checks all six core profile fields required by the backend (`name`, `surname`, `emailAddress`, `address`, `mobileNumber`, `imageUrl`). If any field is blank, the user is redirected to profile completion (`/business/user` or `/indivisuals/user`) before ever reaching the agreement screen. This prevents users from landing on the agreement screen in a state that would cause the subsequent acceptance PATCH to fail.

### New tests

- `terms-conditions.component.spec.ts` — 6 new test cases covering `buildSafePayload()` (strips blank imageUrl, preserves non-blank), `isRequiredFieldError()` (400 with string body, 400 with JSON `message`, 400 with JSON `error`, non-400 error, no error), and `navigateToProfileUpdate()` (business URL context, individual URL context).
- `dashboard.component.spec.ts` — 12 new test cases covering `isProfileCompleteForTerms()` (all 6 required fields present, each of the 6 fields blank, each of the 6 fields null) and the proactive routing gate integration (user with blank imageUrl redirected to profile update instead of ICA screen).

**Total test count on release branch: 714 (Gate 2 regression — 714/714 PASS)**

### Root cause

The ijudi-api backend added strict `imageUrl` validation on `PUT/PATCH /customer/{id}` (committed `3340ec49`, deployed in ijudi-api v1.13.0). The `TermsConditionsComponent.acceptTerms()` method was constructing the PATCH payload by spreading the locally-cached `UserProfile` object directly — including whatever value `imageUrl` held in local storage. For users who registered before the imageUrl field was required, that value was `""`. Every PATCH in `acceptTerms()` sent `imageUrl: ""`, which the new backend validation rejected with `400 "imageUrl is required"`. The user had no way past this screen because the agreement acceptance was the only action on the page.

### Breaking changes

None. Pure frontend bugfix — no API contract, routing, or data model changes.

### Rollback steps

1. Firebase Hosting: `firebase hosting:rollback --project izinga-onboarding-prod` (or select the previous release — v1.18.0 — in the Firebase console Hosting history).
2. Pure frontend deploy. No database migration, no API contract change. Rolling back to v1.18.0 is safe independently.

### Smoke test plan (post-deploy — minimum checks within 15 minutes)

1. Log in as a user who previously had a blank `imageUrl` (or create a test account with no profile photo set) — expected: user is routed to profile completion screen before reaching ICA/T&Cs, not directly to the agreement screen.
2. Complete profile (add all 6 required fields including a photo) — expected: user is then routed to ICA/T&Cs acceptance screen without error.
3. Accept ICA/T&Cs as a driver — `acceptTerms()` PATCH — expected: agreement saved, user routed to training guide. No `400 "imageUrl is required"` error.
4. Accept T&Cs as a store owner — expected: agreement saved, user routed to dashboard. No `400` error.
5. Complete profile as a new user with genuinely missing fields (do not add imageUrl) — expected: profile-incomplete CTA visible in TermsConditionsComponent if somehow reached; clicking it navigates to profile-update screen.

### Post-deployment monitoring

- 15 min: No `400 "imageUrl is required"` errors visible in backend logs; ICA/T&Cs screen loads for fully-profiled users without error.
- 1 hour: Driver ICA acceptance funnel — completion rate should be normal. Any spike in profile-update page visits is expected (users being routed there proactively) and healthy.
- 24 hours: Growth & Analytics to watch for anomalies in driver and store-owner onboarding completion rate. Resolution of this incident should show as an improvement.

### Gate citations

- Feature Brief: Lindani Masinga — direct authorization 2026-10-08 (this conversation)
- Code Review Gate 1 (bugfix/terms-acceptance-stale-imageurl): PASS WITH MINOR NOTES — no blocking items
- Code Review Gate 1 (bugfix/dashboard-profile-completeness-check): PASS WITH MINOR NOTES — no blocking items
- QA Gate 1 (bugfix/terms-acceptance-stale-imageurl): PASS 702/702 — independently re-run by QA
- QA Gate 1 (bugfix/dashboard-profile-completeness-check): PASS 708/708 — independently re-run by QA
- QA Gate 2 (release/1.19.0 full regression): PASS 714/714 — 2026-10-08 (Release Manager)
- Dev build (Gate 2): CLEAN — no errors, pre-existing budget warnings only — 2026-10-08

**Approved by:** Lindani Masinga — 2026-10-08

---

## [1.18.0] — 2026-10-08

**Release type:** Feature (P2) — app-wide Bootstrap 5→4 compatibility shim, Material Icons migration, and full visual overhaul of Chat Sessions and Pending Approvals. The shim activates previously silent `fw-bold`, `me-*`, `ms-*`, `gap-*`, `visually-hidden`, and gutter utilities across 44 templates app-wide. No API contract changes.

**Summary:** Fixes six high/medium severity live-audit UI bugs on Chat Sessions and Pending Approvals, aligns both pages to the iZinga design language, resolves a root-cause Bootstrap 5/4 utility mismatch affecting the entire app, migrates Font Awesome icon references to Material Icons, and extracts a shared avatar utility module.

### Changes

- [NEW] `src/styles/bootstrap5-compat.css` — Bootstrap 5 utility compatibility shim registered in `angular.json` (before `styles.css`, for both build and test configs). The app loads Bootstrap 4.5.0 but templates use Bootstrap 5 utility names (`me-*`, `ms-*`, `fw-bold`, `visually-hidden`, `gap-*`, `g-0`/`g-md-3`, `btn-close`, `start-100`/`translate-middle`). Every BS5 utility was a silent no-op in BS4. The shim re-declares all observed BS5 names with exact BS4-equivalent semantics — 44 templates gain working spacing, bold typography, and layout utilities without any markup changes. File is self-documenting with a removal note for when the app upgrades to Bootstrap 5.
- [NEW] `src/app/util/avatar.util.ts` — shared `getInitials` and `getAvatarColor` helpers extracted from inline component code. Deterministic string hash, iZinga palette (6 colors), phone-number safe (strips leading `+27`/`0`). Both Chat Sessions and Pending Approvals delegate here.
- [NEW] `src/app/util/avatar.util.spec.ts` — 14 unit tests covering `getInitials` (single name, two-word, phone-number, empty string) and `getAvatarColor` (all 6 palette slots, boundary).
- [NEW] `styles.css` global `.iz-*` utility classes — `.iz-card` (+ teal/green/gold/coral/amber/muted surface variants), `.iz-badge` (6 color variants), `.iz-badge--onbrand` (rgba-white/white-text for badges on colored surfaces), `.iz-notice` (review/blocked/success alert banners), `.iz-section-label`, `.iz-icon-chip`, `.iz-avatar`, `.btn-outline-brand`, dark-theme `.btn-close` inversion, token-based table borders, `.iz-scroll` thin scrollbar helper, `input-group-text` token override (removes Bootstrap's hardcoded `#e9ecef`). New `--chat-bubble-incoming-bg` CSS token (light: `#e0dede`, dark: `#3D3D3D`). Material Icons sizing rules (`.btn .material-icons`, `.material-icons.md-18`).
- [FIX] Chat Sessions — list-item hover color reverted to dark-theme-safe tokens (`--bkg-card-color`, `--text-color`). Bootstrap's hardcoded `#f8f9fa`/`#495057` was overriding the token-based dark theme, causing list items to flash to near-white on hover. `trackBySessionId` and `trackByStoreId` added — eliminates DOM thrash on Firestore push that extended sticky-hover on mobile.
- [FIX] Chat Sessions — incoming customer message bubble was invisible in dark theme (background matched container). `--chat-bubble-incoming-bg` token applied to `.chat-bubble.customer-message`.
- [FIX] Chat Sessions — message composer input-group stacked on mobile at 375 px (Bootstrap 4/5 default `flex-wrap:wrap`). Fixed with `flex-wrap:nowrap` + `min-width:0` on the text input. Composer buttons given `min-width:44px` to meet minimum touch target size.
- [FIX] Chat Sessions — inset-shadow `box-shadow: inset 3px 0 0 <token>` replaces `border-left` on `.chat-interface-card`. Global `.card { border:none !important }` was overriding `border-left` component rules.
- [FIX] Chat Sessions + Pending Approvals — all `<i class="fa fa-*">` icons replaced with Material Icons ligatures (`<i class="material-icons">name</i>`). The app does not load Font Awesome; every Font Awesome icon rendered as a zero-width blank square (send, attach, gear, refresh, close buttons were invisible).
- [FIX] Chat Sessions — `data-bs-toggle` corrected to `data-toggle` on the settings dropdown (Bootstrap 4 JavaScript attribute).
- [FIX] Pending Approvals — avatar placeholder was near-white `bg-light` background (`#f8f9fa`) in dark theme. Replaced with `.iz-avatar` initials chip (deterministic color from `avatar.util`, white text).
- [FIX] Pending Approvals — nav-tabs overflow on mobile caused rows to overlap. Fixed with `overflow-x:auto` + `flex-wrap:nowrap` + `white-space:nowrap` at ≤768 px. Thin scrollbar via `.iz-scroll`.
- [FIX] Pending Approvals — tab strip border-bottom was Bootstrap's hardcoded `#dee2e6`. Overridden with `rgba(128,128,128,0.2)` on `.pending-tabs` (matches global hairline token).
- [FIX] Pending Approvals — `*ngIf="selectedUser.bank"` guard on `ng-container` wrapping Bank Information section. Label no longer renders when no bank data is present. Coordinates `*ngIf` also excludes the `(0,0)` placeholder case. Both desktop panel and mobile modal copies kept identical per deferred Issue 6.
- [FIX] Pending Approvals — inset-shadow accent on `.profile-review-card` only (not on `.modal-content`). Previous commit had added the shadow to both, producing a double teal line at 375 px.
- [FIX] Pending Approvals — `trackByUserId` now returns `string` always: `user.id ?? user.mobileNumber ?? index.toString()`. Eliminates undefined-return branch.
- [FIX] `quote-approval/pending-approvals.component.css` and `quote-approval/quote-approval.component.css` — hardcoded `border-color:#dee2e6` replaced with `rgba(128,128,128,0.2)` (matches global hairline token; cosmetic dark-theme fix).
- [IMPROVED] Chat Sessions and Pending Approvals HTML/CSS fully rewritten to `.iz-*` design language — matching the visual language established by the Dashboard and Welcome pages. Status chips (`.iz-badge`), empty states (`.iz-icon-chip`), alert banners (`.iz-notice`), section headings (`.iz-section-label`), card surfaces (`.iz-card`), secondary action buttons (`.btn-outline-brand`). No hardcoded hex greys remain in component CSS.

### Breaking changes

None. The Bootstrap 5→4 shim is purely additive CSS — it does not override any existing Bootstrap 4 class, only adds previously-missing BS5 names. All changes are confined to CSS and template markup; no API or data contract changes.

### Known issues (tracked separately)

- **FA-ICONS-REMAINING**: Eight templates still use Font Awesome `fa fa-*` icons that have never rendered (the app never loaded Font Awesome): `user-update`, `user-management`, `messanger-orders`, `restricted-regions`, `add-restricted-region`, `referral-partner-enrollment`, `user-config-management`, `post-ica-training`. These are unchanged by this release and tracked as a follow-up migration.

### Rollback steps

1. Firebase Hosting: `firebase hosting:rollback --project izinga-onboarding-prod` (or select the previous release — v1.17.0 — in the Firebase console Hosting history).
2. Pure frontend deploy. No database migration, no API contract change. Rolling back to v1.17.0 is safe independently.

### Smoke test plan (post-deploy — minimum checks within 15 minutes)

1. Dashboard page (any logged-in user) — expected: section headings and stat card labels are bold (`fw-bold` shim active), avatar gutters present (`me-3` shim active). In dark theme: headings remain dark-theme-safe color, not Bootstrap default near-black.
2. Store owner signup / `user-update` form — expected: form row gutters render correctly (Bootstrap `g-md-3` shim active; columns are spaced, not flush). `visually-hidden` screen-reader labels render with zero visible height.
3. Chat Sessions page — open in dark theme — expected: all list items remain dark-themed on hover (no near-white flash). Send and attachment buttons are visible (Material Icons). Composer input and buttons remain on one row at 375 px.
4. Chat Sessions — open a conversation — expected: customer message bubble is visually distinct from the card background in dark mode (visible, not invisible). Session count badge on the Active filter is readable on the teal surface.
5. Pending Approvals — view a pending user with no bank data — expected: "Bank Information" section label does not appear.
6. Pending Approvals — view a pending user on a 375 px viewport — expected: teal accent appears on the profile review card only (one line). Not a double line at the far-left modal edge.
7. Pending Approvals — view a pending user on desktop — expected: approve/reject buttons visible (Material Icons); avatar shows initials in iZinga palette color.

### Post-deployment monitoring

- 15 min: App loads cleanly; no console errors on chat or pending-approvals routes; dashboard headings visually bold on first load.
- 1 hour: No spike in JS errors; driver/store chat functional; pending approvals actionable (buttons visible and clickable).
- 24 hours: Growth & Analytics to watch for anomalies in admin session volume or driver approval rate (a broken UI would suppress completions).

### Gate citations

- Feature Brief: Lindani Masinga — direct authorization 2026-10-08
- Code Review Gate 1 (3 commits): PASS WITH MINOR NOTES — notes resolved in commit `131b2f3`
- Code Review incremental (`ecd6409`+`7f99075`): PASS WITH MINOR NOTES (no required fixes) — 2026-10-08
- QA Gate 1 (initial, 3 commits): PASS 696/696 — 2026-10-08
- QA Gate 1 (re-run, 5 commits): PASS 696/696 — 2026-10-08 (independently verified by Release Manager)
- Visual verification (mobile + desktop, light + dark): Lindani Masinga — 2026-10-08

**Approved by:** Lindani Masinga — 2026-10-08

---

## [1.17.0] — 2026-10-08

**Release type:** Feature (P2)

**Summary:** Adds PayFast subscription billing frontend (tier selection, checkout flow), store owner onboarding tier UX, and a batch of OTP/signup UX fixes found during furniture-delivery E2E testing. Complements ijudi-api v1.12.0 which ships the backend billing module.

### Changes

- [NEW] `TierSelectionComponent` — store owners pick a subscription tier (Free, Premium Tier 1, Premium Tier 2) after completing profile creation. PREMIUM_1 and PREMIUM_2 are disabled with "Coming Soon" state; only FREE tier is activatable in this release.
- [NEW] PayFast subscription checkout flow — `SubscriptionCheckoutComponent` shows billing disclosure before initiating payment via `POST /merchant/subscription/initiate`. `storeId` resolved from Firebase JWT claim server-side (IDOR-safe). Sandbox URL in `environment.ts`, production URL in `environment.prod.ts`.
- [NEW] `WelcomeBusinessComponent` dashboard redesign — personalized greeting, tinted-surface stat cards, legal document hierarchy (ICA, T&Cs) clearly surfaced.
- [FIX] OTP placeholder role=null handling — `role == null` is now the correct signal for a new signup in progress; `role == CUSTOMER` is no longer used as the placeholder sentinel (aligns with ijudi-api backend fix).
- [FIX] `UserUpdateComponent.createCustomer()` and `updateCustomer()` — required-field guards (roleDescription, name, surname, emailAddress, city, bank fields) correctly prevent API call when fields are blank. Template has `novalidate` and submit buttons are outside the `<form>` element, making these component-level guards the only validation layer.
- [FIX] `loadUserConfig()` — `isDriverFlow()` filter restored: drivers on the driver signup flow see only MESSENGER and MESSENGERADMIN role options; they are not shown irrelevant store or customer roles.
- [FIX] `BusinessUpdateComponent` — bank configs loaded via `getBankConfigs()` on init; previously missing call caused bank selection to show empty.
- [FIX] `TermsConditionsComponent` — fresh profile fetch via `getCustomerById` on init; role-based display (ICA, T&Cs sections) now reflects the latest profile state from the server, not only the locally cached version.
- [FIX] Continue button pinned to viewport bottom on TierSelectionComponent (fixed-bottom pattern).
- [FIX] Bootstrap 4 column gap compatibility — `g-3` replaced with `mb-3` on columns (Bootstrap 4 does not support gap utilities on `.row`).
- [FIX] Backend error messages surfaced to user on `createCustomer` and `updateCustomer` — previously swallowed, leaving user with no feedback on server-side validation failures.
- [FIX] Dashboard CUSTOMER+driver-userType gate — `/individuals/` route now correctly guarded for users who have `role == CUSTOMER` but `userType == driver`, routing them to profile setup instead of the customer dashboard.
- [IMPROVED] `src/assets/legal/driver-ica-v2.md` — minor textual correction (no clause changes).

### Breaking changes

None. All changes are additive UI fixes. No API contract changes.

### Dependency on ijudi-api v1.12.0

This release requires ijudi-api v1.12.0 (already live). The PayFast checkout flow calls `POST /merchant/subscription/initiate` (new endpoint in v1.12.0). Deploying this frontend before the backend was live would cause 404 errors on that endpoint — backend was deployed first per the correct deployment sequence.

### Known issues (tracked separately)

- **BILLING-PROD-GATE**: PayFast merchant 16791971 production rate confirmation and BackOffice setup must be completed before PREMIUM tiers are activated. Free tier activation is safe. PREMIUM_1 and PREMIUM_2 are disabled ("Coming Soon") — no user can select them.
- **MERCHANT-ICA-ATTORNEY**: MERCHANT_ICA code comment notes attorney review by Jason van der Merwe is pending. ICA acceptance gate is active for all new stores. Recommend obtaining written sign-off before PREMIUM tiers are activated.

### Rollback steps

1. Redeploy the previous build artifact (v1.16.0 — commit `8057e14` on `main`).
2. Firebase Hosting rollback: `firebase hosting:rollback --project izinga-onboarding-prod` (or equivalent via Firebase console — select previous release).
3. No database migration involved — this is a pure frontend deploy. Rolling back the frontend to v1.16.0 while keeping ijudi-api v1.12.0 is safe: the new backend endpoints simply won't be called.
4. Notify Lindani and Hloniphani of rollback trigger conditions (OTP signup failure spike, store creation 500 rate, PayFast checkout 404).

### Smoke test plan (post-deploy — minimum checks within 15 minutes)

1. New store owner registration via WhatsApp OTP — OTP completes with `role=null` placeholder, profile setup reaches TierSelectionComponent — expected: Free tier shown and selectable, PREMIUM tiers show "Coming Soon".
2. Complete Free tier selection — `POST /merchant/subscription/initiate` with tier=FREE — expected: checkout page reached (or direct activation if Free does not require PayFast), no 500.
3. Driver signup flow — role config dropdown — expected: only MESSENGER and MESSENGERADMIN roles shown, not store or customer roles.
4. Store owner dashboard after login — expected: personalized greeting, bank config loaded in BusinessUpdateComponent, ICA status correct.
5. TermsConditionsComponent for a STORE_ADMIN — expected: Merchant ICA section visible and correct, Driver ICA section not shown.

### Post-deployment monitoring

- 15 min: Angular app loads cleanly, no console errors on store onboarding flow; OTP signup funnel drop-off not elevated.
- 1 hour: Store creation success rate; TierSelectionComponent renders for new store owners; no 404 on `/merchant/subscription/initiate`.
- 24 hours: Growth & Analytics to watch for OTP funnel anomalies; confirm driver signup flow shows correct role options.

### Gate citations

- Feature Brief: Lindani Masinga — direct authorization 2026-10-08 (this conversation)
- Code Review: PASS — iZinga Code Reviewer, 3 rounds (2026-10-08)
  - Round 1: FAIL — 101 test failures; developer fixed
  - Round 2: FAIL — validation-gate regression + isDriverFlow() removal; developer fixed
  - Round 3: PASS — all issues resolved, no required fixes
- QA Gate 1: PASS — 652/652, 0 failures (2026-10-08)

**Approved by:** Lindani Masinga — 2026-10-08
