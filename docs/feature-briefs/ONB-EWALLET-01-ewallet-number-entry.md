# Feature Brief: ONB-EWALLET-01 — eWallet Number Double Entry + Email Optional

**Feature name:** eWallet Number Double Entry + Email Optional

**Status:** Approved for Implementation

**Requested by:** Lindani Masinga (CEO), 2026-12-13

**Stage 0:** APPROVED — Head of Strategy & BD, 2026-12-13. Priority: P0 (payout reliability).

**Business objective:** Drivers and messengers who select eWallet as their payout method currently have their mobile login number silently pre-populated as the destination eWallet number. This means a driver who changed their SIM or uses a separate money-receiving number has no way to enter the correct number, and iZinga has no confirmation that the stored number is intentional. Wrong or blank eWallet numbers cause FNB Send Money payout failures and require manual intervention before each payout run. This change replaces silent login-number pre-population with explicit entry — existing eWallet users see their saved payout number pre-loaded so they can confirm or correct it; new eWallet users get empty fields and must enter the number consciously. All users must confirm the number a second time before saving.

Additionally, some drivers do not have an email address. The email field across onboarding is made optional, with a BLOCKER fix to the dashboard redirect loop that the required-email gate causes for email-less drivers.

**Audience:** Drivers / Messengers (izinga-onboarding users)

**Products affected:**
- `izinga-onboarding` — `src/app/user-update/user-update.component.ts` and `.html` (eWallet + email optional)
- `izinga-onboarding` — `src/app/dashboard/dashboard.component.ts` and `.spec.ts` (BLOCKER: email gate redirect loop)
- `izinga-onboarding` — `src/app/business-update/business-update.component.html` (store email optional)
- `izinga-onboarding` — `src/app/user-management/user-management.component.ts` (admin create/edit blank email to null)

**Linked backend requirements (separate ticket ONB-EWALLET-01b — out of scope for this brief):**

The email-optional audit identified the following `ijudi-api` follow-ups. None are needed to unblock this frontend release. All are deferred to ONB-EWALLET-01b pending CEO/co-founder timing decision.

| # | File / location | Required change |
|---|---|---|
| B-01 | `UserProfileService` ~line 411 | `validateUserProfileForUpdate`: normalise blank email → null instead of returning HTTP 400; apply to both create and update paths. Update `UserProfileValidationTest` ~lines 383–389. |
| B-02 | `StoreService` create + update | Same normalise-blank-to-null treatment for store email fields. |
| B-03 | `DailyPayoutEmailNotificationService` ~line 61 | Skip blank emails (`takeIf { it.isNotBlank() }`); wrap each send in per-send try/catch so a single MailerSend 422 (blank address) cannot abort the loop or trigger re-sends. A single blank store email currently stops all payout emails. |
| B-04 | `EmailNotificationService` ~lines 49/58 | Filter admin recipient list with `hasText`; an admin record without an email currently causes MailerSend to reject the entire new-order email to all admins. |
| B-05 | `PayFastCheckoutService` ~lines 142/168 | Do not fall back to owner ID as email; omit `email_address` parameter when blank. Verify in PayFast sandbox before merging. |
| B-06 | `validateBankForProfile` | Require a valid SA mobile `accountId` for EWALLET type (from original ONB-EWALLET-01b scope; unchanged). Confirm no existing client — admin user-management create, Flutter app, MCP tools — sends EWALLET without `accountId` before implementing. |

Already safe (no change required): payout CSV (`CsvWriter` already skips blank emails since v1.23.1), order event emails, MongoDB (no email index), Firebase Auth (phone-keyed), missing-fields / approval gates, izinga-pay.

**UI/UX design spec:** `docs/design-specs/ONB-EWALLET-01-design-spec.md` (being authored in parallel by the iZinga Onboarding UI/UX Developer). No developer may touch UI code until that spec is committed and reviewed.

---

## CEO decisions recorded

**2026-12-13 — Lindani Masinga (eWallet pre-population):** If the profile already has `bank.type = 'EWALLET'` with a saved `bank.accountId`, populate BOTH the eWallet number and confirm fields with that saved value (displayed in local `0XXXXXXXXX` format) on page load, so the driver can save without retyping if the number is still correct. Fields are never populated from the login `mobileNumber` or any other source — only from a saved eWallet `bank.accountId`. New users and users whose current payout type is Bank Account get empty fields. If the user edits the primary eWallet field, the confirm field must be cleared and require re-entry. If the saved value is not a valid SA mobile (e.g. blank, wrong length, wrong prefix), pre-populate both fields with what is stored but flag a validation error on load so the driver must correct it.

**2026-12-13 — Paste policy (PO decision):** Pasting into the confirm eWallet field is permitted. Blocking paste degrades accessibility for users with motor impairments; paste combined with double-entry and format validation provides sufficient signal of intentional entry.

**2026-12-13 — Lindani Masinga (email-optional):** Email Address must not be a required field on the user-update screen. Remove the red asterisk and the `showEmailError` required-field checks. Format validation is retained but triggered only when something is typed. When the email field is empty, send `emailAddress: null` — not `""`.

**2026-12-13 — OQ-EMAIL-01 CLOSED (email clear behaviour):** The audit confirmed that `ProfileServiceImpl.update` uses `BeanUtils.copyProperties`, so sending `null` for `emailAddress` DOES overwrite and clear the stored value — null is not "unchanged" on this backend. A driver can therefore clear their stored email by leaving the field empty and saving. This is intentional and acceptable behaviour; no additional "clear email" UI is needed. REQ-23 (prior scope boundary) is superseded.

---

## Out of scope

- Admin user-management "Create user" screen eWallet pre-population (`user-management.component.ts` ~lines 305–340) — that screen pre-populates the login number as the eWallet accountId. Deferred; flagged as a follow-up. *(Email null-conversion for the admin create/edit paths IS in scope — see REQ-27.)*
- Backend ijudi-api changes (B-01 through B-06 above) — deferred to ONB-EWALLET-01b.
- Data clean-up of existing drivers whose stored eWallet `accountId` is wrong or blank — flagged to Hloniphani / Lindani for manual review before the next payout run after this release.
- Flutter ijudi app — not in scope; eWallet entry path in the Flutter app is a separate ticket.
- Any change to the Bank Account payout path.
- Any change to the R3000 daily FNB ATM withdrawal notice.
- `subscription-checkout.component.ts` ~line 60 email gate — KEPT intentionally; PayFast requires an email to process a subscription. See REQ-28 note.

---

## Requirements

### eWallet number double entry

**REQ-01:** When the user selects the eWallet payment type and their profile does **not** have a saved eWallet payout record (new driver, or driver whose current `bank.type` is `'BANK_ACC'`), display two empty text input fields: "eWallet number" and "Confirm eWallet number". Neither field is populated from the login `mobileNumber` or any other source.

**REQ-02:** When the user selects the eWallet payment type and their profile has a saved eWallet payout record (`bank.type === 'EWALLET'` with a non-blank `bank.accountId`), both the eWallet number and confirm fields must be pre-populated on page load with that saved `bank.accountId` value, normalised to `0XXXXXXXXX` format for display. The login `mobileNumber` is never used as a population source.

**REQ-03:** If the saved `bank.accountId` for an existing eWallet user is not a valid SA mobile number (e.g. blank, wrong length, wrong prefix), pre-populate both fields with the stored value as-is, and display an inline format-error on the primary field on page load so the driver is immediately aware they must correct it before saving.

**REQ-04:** When the user toggles away from eWallet to Bank Account and then back to eWallet within the same session:
- If the profile's saved `bank.type` is `'EWALLET'`, restore both fields to the saved `bank.accountId` value (normalised `0XXXXXXXXX`).
- If the profile's saved `bank.type` is not `'EWALLET'` (e.g. `'BANK_ACC'`), both fields are cleared and empty.
- Any values the user typed before toggling away are discarded.

**REQ-05:** If the user edits the primary "eWallet number" field (keypress, paste, or clear), the confirm field must be cleared immediately so the user must re-enter it.

**REQ-06:** When eWallet is selected, both fields are required. The Save/Submit action must be blocked if either field is empty, displaying an inline field-level error message on the empty field.

**REQ-07:** The two eWallet fields must match exactly (after normalisation — see REQ-09). If they do not match, the Save action must be blocked and an inline error must appear on the confirm field.

**REQ-08:** The entered number must be a valid South African mobile number. Accepted input formats:
- `0XXXXXXXXX` — 10-digit local format
- `+27XXXXXXXXX` — E.164 with plus
- `27XXXXXXXXX` — E.164 without plus
- Spaces and dashes in any position are stripped before validation.
- Allowed mobile prefixes after normalisation to 10 digits: `06X`, `07X`, `08X` (i.e. the leading two digits of the 10-digit normalised number must be `06`, `07`, or `08`).
- If the number fails this validation, the Save action must be blocked and an inline error must appear on the primary eWallet field.

**REQ-09:** On save, the value stored in `bank.accountId` must be the 10-digit local format `0XXXXXXXXX`. Any `+27` or `27` prefix must be stripped and replaced with `0` before storage. `bank.type` remains `'EWALLET'`, `bank.name` remains `'fnb'`, `bank.branchCode` remains `'250655'`.

**REQ-10:** `bank.phone` continues to be seeded from `userProfile.mobileNumber` (login number) on save. This is a backend requirement and must not be changed.

**REQ-11:** The existing label "Funds will be paid to your mobile number {{phoneNumber}} and can be Withdrawn on any FNB ATM" must be replaced with neutral copy that does not reference the user's login mobile number. Exact wording to be specified in the UI/UX design spec (`docs/design-specs/ONB-EWALLET-01-design-spec.md`).

**REQ-12:** The confirm eWallet field must have `autocomplete="off"` set on the HTML element to discourage browser autofill on that field.

**REQ-13:** Pasting into the confirm eWallet field is permitted (see CEO/PO decisions above).

**REQ-14:** The R3000 daily FNB ATM withdrawal notice below the eWallet section must remain unchanged.

**REQ-15:** The Bank Account payout path (all fields, all validation, all save logic) must be entirely unchanged by this feature.

**REQ-16:** `user-update.component` unit tests must cover: (a) both fields empty on page load for a new eWallet user; (b) both fields pre-populated with saved `accountId` for an existing eWallet user; (c) pre-populated with invalid value triggers format error on load; (d) toggle restore and clear behaviour per REQ-04; (e) editing primary field clears confirm field; (f) required validation when fields are empty; (g) mismatch error; (h) invalid SA mobile format rejection; (i) accepted formats normalising to `0XXXXXXXXX` on save; (j) Bank Account path unaffected; (k) `autocomplete="off"` on confirm field.

**REQ-17:** This change is released as a minor version increment. Current version is `1.31.0`; release version is `1.32.0`.

### Email Address — optional field (user-update)

**REQ-18:** The Email Address field on the user-update screen must not be a required field. Remove the red asterisk visual marker from the Email Address label.

**REQ-19:** Remove the `showEmailError` required-field guard from both save paths in `user-update.component.ts` (~line 180 and ~line 321). Email absence alone must never block Save.

**REQ-20:** Retain email format validation (must be a valid email address format). Format validation is triggered only when the user has typed something into the email field (non-empty). An empty email field must not trigger a format-validation error.

**REQ-21:** When the email field is empty at save time, send `emailAddress: value?.trim() || null` — never an empty string `""`. (Sending `""` causes `ijudi-api validateUserProfileForUpdate` to return HTTP 400 "emailAddress is required". Sending `null` clears any previously stored email via BeanUtils.copyProperties — this is intentional per OQ-EMAIL-01 closure above.)

**REQ-22:** When the email field is non-empty and contains a valid format, include the email value in the save payload unchanged.

**REQ-23:** A driver who already has a stored email address CAN clear it from this screen by leaving the email field empty and saving. Sending `null` via `BeanUtils.copyProperties` overwrites the stored value. No additional UI is required. (OQ-EMAIL-01 closed — see CEO decisions.)

**REQ-24:** `user-update.component` unit tests for email must cover: (a) save with empty email — payload contains `null`; (b) save with valid email — payload contains the typed email; (c) typing an invalid email format triggers inline format-error; (d) clearing the email field after typing — format-error is hidden; (e) an existing user with stored email — email field pre-populated on load; (f) user clears email field and saves — payload sends `null` and save succeeds.

### Email Address — dashboard redirect loop BLOCKER

**REQ-25:** `dashboard.component.ts` ~line 284: `isProfileCompleteForTerms` includes `'emailAddress'` in its `requiredFields` array. Remove `'emailAddress'` from that array. Without this fix, any driver whose profile has no email is redirected from dashboard → profile → dashboard in an infinite loop after this release makes email optional. Update comments at ~lines 140 and 275 to reflect that email is no longer required. Update `dashboard.component.spec.ts` ~line 802: remove `emailAddress` from the `missingField` union type or test assertion that covers this guard.

### Email Address — store profile (business-update)

**REQ-26:** `business-update.component.html` ~line 43: remove the `required` attribute from the store email input. Mark the field as optional in the UI label. The component's save path must send `null` (not `""`) when the store email field is blank. Blank store email addresses currently break the 5pm payout email job (B-03 in the backend follow-up table); the frontend null-send reduces the blast radius until B-03 is deployed.

### Email Address — admin user-management (admin create + edit)

**REQ-27:** `user-management.component.ts`:
- Admin create (~line 71): before calling `registerCustomer`, convert a blank email field value to `null` (use `email?.trim() || null` or equivalent).
- Admin edit (~line 263): before calling `updateCustomer`, apply the same blank-to-null normalisation. The edit path currently returns HTTP 400 when an admin clears a user's email field.

### Subscription checkout — email gate (no code change)

**REQ-28 (note only, no code change):** `subscription-checkout.component.ts` ~line 60 email gate is intentionally kept. PayFast requires a valid email to process a subscription checkout. QA must verify during T-04 that the redirect or error message shown when a driver without an email reaches the subscription checkout is still correct now that onboarding no longer collects email as a required field. If the message is misleading, a copy-only change may be raised as a separate ticket.

---

## Acceptance criteria

### eWallet ACs

**AC-01:** Given the driver has no saved payout record (or `bank.type !== 'EWALLET'`), when the payout settings screen loads with eWallet selected, then both "eWallet number" and "Confirm eWallet number" fields are empty.

**AC-02:** Given the driver has a saved payout record with `bank.type === 'EWALLET'` and `bank.accountId = '0821234567'`, when the payout settings screen loads, then the "eWallet number" field shows `0821234567` and the "Confirm eWallet number" field shows `0821234567`.

**AC-03:** Given the driver has a saved eWallet record with `bank.accountId = '0821234567'`, when the driver edits the primary "eWallet number" field (types any character), then the confirm field is immediately cleared and shows empty.

**AC-04:** Given the driver has a saved eWallet record with `bank.accountId` that is an invalid SA mobile (e.g. blank or wrong prefix), when the payout settings screen loads, then both fields are pre-populated with the stored value and an inline format-error is visible on the primary field without the user having attempted to save.

**AC-05:** Given the driver is on the eWallet tab, when the driver toggles to Bank Account and then back to eWallet, then both fields are restored to the saved `bank.accountId` value (if `profile.bank.type === 'EWALLET'`), or cleared (if `profile.bank.type !== 'EWALLET'`).

**AC-06:** Given eWallet is selected and both fields are empty, when the driver attempts to save, then the Save action is blocked and an inline required-field error appears on each empty field.

**AC-07:** Given eWallet is selected and the primary field has a value but the confirm field is empty, when the driver attempts to save, then the Save action is blocked and an inline required-field error appears on the confirm field.

**AC-08:** Given eWallet is selected and the two fields contain different values, when the driver attempts to save, then the Save action is blocked and an inline mismatch error appears on the confirm field.

**AC-09:** Given eWallet is selected and the driver enters `0821234567` in both fields, when the driver saves, then `bank.accountId` is stored as `0821234567`.

**AC-10:** Given eWallet is selected and the driver enters `+27821234567` in both fields (spaces/dashes stripped), when the driver saves, then `bank.accountId` is stored as `0821234567` (normalised to 10-digit local format).

**AC-11:** Given eWallet is selected and the driver enters `27821234567` in both fields, when the driver saves, then `bank.accountId` is stored as `0821234567`.

**AC-12:** Given eWallet is selected and the driver enters a number whose two leading digits after normalisation are not `06`, `07`, or `08` (e.g. `0121234567` — landline prefix), when the driver attempts to save, then the Save action is blocked and an inline format-error appears on the primary eWallet field.

**AC-13:** Given eWallet is selected and the driver successfully saves a valid eWallet number, then `bank.type === 'EWALLET'`, `bank.name === 'fnb'`, `bank.branchCode === '250655'`, and `bank.phone` equals the driver's login mobile number (unchanged from current behaviour).

**AC-14:** Given the driver selects Bank Account payout type, when they interact with any Bank Account fields or attempt to save, then all existing Bank Account validation, error messages, and save logic behave identically to the behaviour on the `develop` branch before this feature was merged.

**AC-15:** Given the eWallet section is visible, then the R3000 daily FNB ATM withdrawal notice is present and its content is unchanged.

**AC-16:** Given the developer inspects the confirm eWallet input HTML, then the element has `autocomplete="off"` set.

### Email ACs (user-update)

**AC-17:** Given the driver is on the user-update screen and the email field is empty, when the driver saves (with all other required fields valid), then the Save action is not blocked by email validation and the request payload sends `emailAddress: null`.

**AC-18:** Given the driver types a valid email address (e.g. `driver@example.com`) into the email field, when the driver saves, then the payload includes `emailAddress: 'driver@example.com'` and no email-related error is shown.

**AC-19:** Given the driver types an invalid email (e.g. `notanemail`), when the driver interacts with the email field, then an inline format-error is displayed. The format-error must not appear when the field is empty.

**AC-20:** Given the Email Address label is rendered on the user-update screen, then there is no red asterisk or other required-field indicator next to it.

**AC-21:** Given a driver has a stored email address `driver@example.com`, when the driver clears the email field and saves, then the payload sends `emailAddress: null` and the save succeeds (no 400 error).

### Email ACs (dashboard — BLOCKER)

**AC-22:** Given a driver whose profile has no email address, when the dashboard loads, then `isProfileCompleteForTerms` does not include `emailAddress` in its required fields and the driver is not redirected to the profile screen.

**AC-23:** Given the developer reads `dashboard.component.spec.ts`, then the `missingField` union type or assertion at ~line 802 does not include `emailAddress`.

### Email ACs (business-update and user-management)

**AC-24:** Given a store owner saves the business-update form with a blank store email field, then the payload sends the email value as `null` (not `""`), and no "required" HTML5 validation error appears on the email field.

**AC-25:** Given an admin creates or edits a user via the user-management screen and leaves the email field blank, then the `registerCustomer` / `updateCustomer` call receives `emailAddress: null` (not `""`), and the operation succeeds without a 400 error.

---

## Email-optional impact audit — resolved (2026-12-13)

Audit completed by orchestrator spot-verification on 2026-12-13. Summary of findings and disposition:

**Frontend — in scope for this release (izinga-onboarding v1.32.0):**
- `dashboard.component.ts` ~284: `isProfileCompleteForTerms` includes `'emailAddress'` → BLOCKER redirect loop. Fix: REQ-25 / AC-22–23.
- `business-update.component.html` ~43: store email marked `required` → Fix: REQ-26 / AC-24.
- `user-management.component.ts` admin create ~71 and edit ~263: blank email sent as `""` → Fix: REQ-27 / AC-25.
- `user-update.component.ts` ~180/321: email required guards → Fix: REQ-18–21 / AC-17–21.
- `subscription-checkout.component.ts` ~60: email gate kept intentionally (PayFast). QA note: REQ-28.

**Backend — deferred to ONB-EWALLET-01b:**
See B-01 through B-06 in the linked backend requirements table above.

**Already safe (no change):** payout CSV, order event emails, MongoDB, Firebase Auth (phone-keyed), missing-fields / approval gates, izinga-pay.

---

## Dependencies

- UI/UX design spec `docs/design-specs/ONB-EWALLET-01-design-spec.md` must be authored and reviewed before the iZinga Onboarding UI/UX Developer begins HTML/CSS changes (T-01 must complete before T-02).
- ijudi-api is not changed by this brief. The backend `/profile` endpoint already accepts the `accountId` value; no API contract change is required for the frontend implementation.
- ONB-EWALLET-01b (backend email normalisation + EWALLET accountId enforcement) — deferred; pending CEO/co-founder timing decision. Does not gate this frontend release.

---

## Risks

- **Existing eWallet drivers with invalid/blank accountIds:** REQ-03 / AC-04 handle this — both fields are pre-populated with the stored invalid value and an error is shown immediately, forcing correction on save. Flagged to Hloniphani and Lindani for manual payout-run review before next run.
- **Login-number pre-population removal:** The existing `ewalletSelected()` call sets `bank.accountId = userProfile.mobileNumber`. This must be removed. Any existing tests asserting on that behaviour must be updated.
- **Dashboard redirect BLOCKER:** REQ-25 is a prerequisite for email-optional to be safe. If dashboard is not updated before the user-update email-optional change is deployed, email-less drivers will be stuck in a redirect loop. T-02 must include both changes.
- **Blank store email and 5pm payout job:** REQ-26 reduces blast radius frontend-side; B-03 (backend per-send try/catch) is still needed for full protection. Release Manager should note this in the deployment checklist.
- **ONB-EWALLET-01b blast radius:** Before B-06 (EWALLET accountId enforcement) is scoped, the Backend Platform / SA must confirm whether admin user-management create, the Flutter app, or MCP tools ever POST an EWALLET bank record without an `accountId`. That check is a dependency for ONB-EWALLET-01b only.
- **No cross-repo contract change required** for this frontend release. Solution Architect review not required before implementation begins.

---

## Agent task breakdown

| # | Task | Agent | Depends on |
|---|---|---|---|
| T-01 | Author and commit UI/UX design spec (`docs/design-specs/ONB-EWALLET-01-design-spec.md`) covering eWallet fields (empty vs. pre-populated states), edit-clears-confirm interaction, format error on invalid pre-populated value, toggle restore/clear behaviour, label replacement copy, `autocomplete="off"`, error states, email optional label treatment, and responsive layout | iZinga Onboarding UI/UX Developer | None |
| T-02 | Implement REQ-01 through REQ-28 across `user-update.component`, `dashboard.component`, `business-update.component`, and `user-management.component`; write unit tests per REQ-16 and REQ-24; update `dashboard.component.spec.ts` per REQ-25 | iZinga Onboarding UI/UX Developer | T-01 (design spec must be committed first) |
| T-03 | AI Code Review of feature branch against all 25 ACs | iZinga Code Reviewer | T-02 |
| T-04 | QA sign-off: live-verify on UAT profile against all 25 ACs (eWallet AC-01–16, email user-update AC-17–21, dashboard AC-22–23, business-update/user-management AC-24–25); verify subscription-checkout email gate still works (REQ-28); UI spacing check at 375 / 768 / 1280 px | iZinga QA & Test Automation | T-03 (PASS verdict) |
| T-05 | Update CHANGELOG.md for v1.32.0 | iZinga Documentation | T-04 |
| T-06 | Release v1.32.0 to production | iZinga Release Manager | T-04 (QA sign-off) + T-05 |

---

## Marketing trigger: No

## UI/UX Designer required: Yes
Agent: iZinga Onboarding UI/UX Developer. Design spec must exist at `docs/design-specs/ONB-EWALLET-01-design-spec.md` and be reviewed before T-02 begins.

## Legal & Compliance required: No
The existing Privacy Policy covers payout identifiers (eWallet numbers are payment routing data, not a new category of personal data). Strategy ruling confirmed: Legal Required N. The eWallet number must not be logged in plaintext anywhere in the application code — enforced at code review in T-03.

## Security note (from Strategy ruling, 2026-12-13)
- eWallet fields must never be populated from the login `mobileNumber` (REQ-01, REQ-02).
- `autocomplete="off"` on the confirm eWallet field (REQ-12, AC-16).
- Mismatch must surface client-side before submit (REQ-07, AC-08).
- Full eWallet number must not be logged or displayed anywhere outside the two input fields.

---

## Definition of done

izinga-onboarding v1.32.0 is live in production. When a driver on the payout settings screen selects eWallet, existing eWallet users see their saved payout number pre-loaded in both fields; new eWallet users see empty fields. No field is ever populated from the login mobile number. If the user edits the primary field, the confirm field clears. Invalid, mismatched, or empty numbers block the save with inline errors. On successful save, `bank.accountId` is stored in `0XXXXXXXXX` format. The Bank Account path and R3000 notice are unchanged. Email Address is no longer a required field across user-update, business-update, and admin user-management; saving with an empty email sends null; format validation still triggers on non-empty input. The dashboard redirect loop for email-less drivers is fixed. All 25 ACs pass QA sign-off on UAT. The Code Review returns PASS. The CHANGELOG records v1.32.0.
