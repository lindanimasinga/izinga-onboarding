# Feature Brief: ONB-EWALLET-01 — eWallet Number Double Entry + Email Optional

**Feature name:** eWallet Number Double Entry + Email Optional

**Status:** Approved for Implementation

**Requested by:** Lindani Masinga (CEO), 2026-12-13

**Stage 0:** APPROVED — Head of Strategy & BD, 2026-12-13. Priority: P0 (payout reliability).

**Business objective:** Drivers and messengers who select eWallet as their payout method currently have their mobile login number silently pre-populated as the destination eWallet number. This means a driver who changed their SIM or uses a separate money-receiving number has no way to enter the correct number, and iZinga has no confirmation that the stored number is intentional. Wrong or blank eWallet numbers cause FNB Send Money payout failures and require manual intervention before each payout run. This change replaces silent login-number pre-population with explicit entry — existing eWallet users see their saved payout number pre-loaded so they can confirm or correct it; new eWallet users get empty fields and must enter the number consciously. All users must confirm the number a second time before saving.

**Audience:** Drivers / Messengers (izinga-onboarding users)

**Products affected:**
- `izinga-onboarding` — `src/app/user-update/user-update.component.ts` and `.html` (primary change)

**Linked backend requirement (separate ticket ONB-EWALLET-01b):**
The backend `validateBankForProfile` in `ijudi-api` does not currently require a valid `accountId` for EWALLET type payout records. The Strategy ruling asks that this be enforced at the backend in the same release. This is recorded here for traceability but is **out of scope for this brief**. It requires a separate Feature Brief (ONB-EWALLET-01b) after the Backend Platform / Solution Architect confirms no existing client (admin user-management create, ijudi Flutter app, MCP tools) sends EWALLET without an `accountId`. Decision pending: same release as this frontend change or a follow-up? **Flagged to Lindani and Hloniphani for decision before this brief is handed to the Release Manager.**

**UI/UX design spec:** `docs/design-specs/ONB-EWALLET-01-design-spec.md` (being authored in parallel by the iZinga Onboarding UI/UX Developer). No developer may touch UI code until that spec is committed and reviewed.

---

## CEO decisions recorded

**2026-12-13 — Lindani Masinga:** If the profile already has `bank.type = 'EWALLET'` with a saved `bank.accountId`, populate BOTH the eWallet number and confirm fields with that saved value (displayed in local `0XXXXXXXXX` format) on page load, so the driver can save without retyping if the number is still correct. Fields are never populated from the login `mobileNumber` or any other source — only from a saved eWallet `bank.accountId`. New users and users whose current payout type is Bank Account get empty fields. If the user edits the primary eWallet field, the confirm field must be cleared and require re-entry. If the saved value is not a valid SA mobile (e.g. blank, wrong length, wrong prefix), pre-populate both fields with what is stored but flag a validation error on save so the driver must correct it.

**2026-12-13 — Paste policy (PO decision):** Pasting into the confirm eWallet field is permitted. Blocking paste degrades accessibility for users with motor impairments; paste combined with double-entry and format validation provides sufficient signal of intentional entry.

**2026-12-13 — Lindani Masinga (email-optional):** Some drivers do not have an email address. Email Address must not be a required field on the user-update screen. The red asterisk and the `showEmailError` required-field checks must be removed (see `user-update.component.ts` ~line 180 and ~line 321). Format validation must be retained but triggered only when something is typed. When the email field is empty, the frontend must send `emailAddress` as `null` or omit it — not as an empty string `""`, because `ijudi-api validateUserProfileForUpdate` returns HTTP 400 "emailAddress is required" for a non-null blank value. Payouts already handle a blank email correctly (`ijudi-api` 1.23.1 `CsvWriter` skips notify when blank). **Open question for Lindani (OQ-EMAIL-01):** With null = "unchanged" semantics, a driver who already has an email address stored cannot clear it from this screen (sending null leaves the existing value untouched on the backend). Is this acceptable, or should a "clear email" path be added? No code change until Lindani decides — the current scope treats null as "do not change existing email".

---

## Out of scope

- Admin user-management "Create user" screen (`user-management.component.ts` ~lines 305–340) — this screen also pre-populates the login number as eWallet. Deferred; flagged as a follow-up.
- Backend `validateBankForProfile` requiring a valid `accountId` for EWALLET — this is ONB-EWALLET-01b (separate ticket, see Linked backend requirement above).
- Data clean-up of existing drivers whose stored eWallet `accountId` is wrong or blank — flagged to Hloniphani / Lindani for manual review before the next payout run after this release.
- Flutter ijudi app — not in scope; eWallet entry path in the Flutter app is a separate ticket.
- Any change to the Bank Account payout path.
- Any change to the R3000 daily FNB ATM withdrawal notice.

---

## Requirements

**REQ-01:** When the user selects the eWallet payment type and their profile does **not** have a saved eWallet payout record (new driver, or driver whose current `bank.type` is `'BANK_ACC'`), display two empty text input fields: "eWallet number" and "Confirm eWallet number". Neither field is populated from the login `mobileNumber` or any other source.

**REQ-02:** When the user selects the eWallet payment type and their profile has a saved eWallet payout record (`bank.type === 'EWALLET'` with a non-blank `bank.accountId`), both the eWallet number and confirm fields must be pre-populated on page load with that saved `bank.accountId` value, normalised to `0XXXXXXXXX` format for display. The login `mobileNumber` is never used as a population source.

**REQ-03:** If the saved `bank.accountId` for an existing eWallet user is not a valid SA mobile number (e.g. blank, wrong length, wrong prefix), pre-populate both fields with the stored value as-is, but display an inline format-error on the primary field on page load so the driver is immediately aware they must correct it before saving.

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

**REQ-16:** The component must include Angular unit tests for every acceptance criterion listed in this brief. Tests must cover: (a) both fields empty on page load for a new eWallet user, (b) both fields pre-populated with saved `accountId` for an existing eWallet user, (c) pre-populated with invalid value triggers format error on load, (d) toggle restore and clear behaviour per REQ-04, (e) editing primary field clears confirm field, (f) required validation when fields are empty, (g) mismatch error, (h) invalid SA mobile format rejection, (i) accepted formats normalising to `0XXXXXXXXX` on save, (j) Bank Account path unaffected, (k) `autocomplete="off"` on confirm field.

**REQ-17:** This change is released as a minor version increment. Current version is `1.31.0`; release version is `1.32.0`.

### Email Address — optional field (same branch, same release)

**REQ-18:** The Email Address field on the user-update screen must not be a required field. Remove the red asterisk visual marker from the Email Address label.

**REQ-19:** Remove the `showEmailError` required-field guard from both save paths in `user-update.component.ts` (~line 180 and ~line 321). Email absence alone must never block Save.

**REQ-20:** Retain email format validation (must be a valid email address format). Format validation is triggered only when the user has typed something into the email field (non-empty). An empty email field must not trigger a format-validation error.

**REQ-21:** When the email field is empty at save time, the value sent in the request payload must be `null` or the field must be omitted — never an empty string `""`. (Sending `""` causes `ijudi-api validateUserProfileForUpdate` to return HTTP 400 "emailAddress is required".)

**REQ-22:** When the email field is non-empty and contains a valid format, include the email value in the save payload unchanged.

**REQ-23 (scope boundary):** A driver who already has a stored email address cannot clear it from this screen in this release. Sending `null` leaves the existing backend value untouched. This is accepted for now pending OQ-EMAIL-01 answer from Lindani. No "clear email" UI or logic is built in this release.

**REQ-24:** Unit tests must cover: (a) save with empty email field — payload contains `null` or omits `emailAddress`, save succeeds; (b) save with valid email — payload contains the typed email, save succeeds; (c) typing an invalid email format triggers inline format-error; (d) clearing the email field after typing — format-error is hidden; (e) an existing user whose profile has a stored email — email field is pre-populated and unchanged on load.

---

## Acceptance criteria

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

### Email Address ACs

**AC-17:** Given the driver is on the user-update screen and the email field is empty, when the driver saves (with all other required fields valid), then the Save action is not blocked by email validation and the request payload sends `emailAddress` as `null` or omits the field.

**AC-18:** Given the driver types a valid email address (e.g. `driver@example.com`) into the email field, when the driver saves, then the payload includes `emailAddress: 'driver@example.com'` and no email-related error is shown.

**AC-19:** Given the driver types an invalid email (e.g. `notanemail`), when the driver interacts with the email field, then an inline format-error is displayed. The format-error must not appear when the field is empty.

**AC-20:** Given the email Address label is rendered on the user-update screen, then there is no red asterisk or other required-field indicator next to it.

---

## Email-optional impact audit — pending

An audit of every other email usage in the platform (backend endpoints, frontends, MCP tools, WhatsApp flows, Firebase Auth) is in progress. Findings will be relayed to the Product Owner. Any backend follow-up will be recorded as a linked requirement (analogous to ONB-EWALLET-01b) once the audit is complete. This placeholder section must be updated or removed before the Release Manager gates v1.32.0.

---

## Dependencies

- UI/UX design spec `docs/design-specs/ONB-EWALLET-01-design-spec.md` must be authored and reviewed before the iZinga Onboarding UI/UX Developer begins HTML/CSS changes (T-01 must complete before T-02).
- ijudi-api is not changed by this brief. The backend `bank.phone` and `bank.accountId` fields are already accepted by the existing `/profile` endpoint; no API contract change is required for the frontend implementation.
- ONB-EWALLET-01b (backend `validateBankForProfile` EWALLET enforcement) — separate ticket; pending CEO/co-founder decision on release timing. Does not gate this frontend change.

---

## Risks

- **Existing eWallet drivers with invalid/blank accountIds:** REQ-03 and AC-04 handle this — both fields are pre-populated with the stored invalid value and an error is shown immediately, forcing correction on save. These drivers must correct their number before the next payout run. Flagged to Hloniphani and Lindani for manual payout-run review.
- **No cross-repo contract change required** for the frontend implementation. The Solution Architect does not need to review this brief before implementation begins.
- **ONB-EWALLET-01b blast radius:** Before the linked backend requirement is scoped, the Backend Platform / SA must confirm whether admin user-management create, the Flutter app, and MCP tools ever POST an EWALLET bank record without an `accountId`. That check is a dependency for ONB-EWALLET-01b only, not this brief.
- **Login-number pre-population removal:** The existing code at `ewalletSelected()` sets `bank.accountId = userProfile.mobileNumber`. This must be removed. If any existing test asserts on that behaviour it must be updated.

---

## Agent task breakdown

| # | Task | Agent | Depends on |
|---|---|---|---|
| T-01 | Author and commit UI/UX design spec (`docs/design-specs/ONB-EWALLET-01-design-spec.md`) covering both eWallet fields (empty vs. pre-populated states), edit-clears-confirm interaction, format error on invalid pre-populated value, toggle restore/clear behaviour, label replacement copy, `autocomplete="off"`, error states, and responsive layout | iZinga Onboarding UI/UX Developer | None |
| T-02 | Implement REQ-01 through REQ-24 in `user-update.component.ts` and `.html`; write unit tests per REQ-16 and REQ-24 | iZinga Onboarding UI/UX Developer | T-01 (design spec must be committed first) |
| T-03 | AI Code Review of feature branch against this brief's ACs | iZinga Code Reviewer | T-02 |
| T-04 | QA sign-off: live-verify on UAT profile against all 20 ACs (eWallet AC-01–AC-16 + email AC-17–AC-20); UI spacing check at 375 / 768 / 1280 px per QA live-verify standards | iZinga QA & Test Automation | T-03 (PASS verdict) |
| T-05 | Update CHANGELOG.md for v1.32.0 | iZinga Documentation | T-04 |
| T-06 | Release v1.32.0 to production | iZinga Release Manager | T-04 (QA sign-off) + T-05 |

---

## Marketing trigger: No

## UI/UX Designer required: Yes
Agent: iZinga Onboarding UI/UX Developer. Design spec must exist at `docs/design-specs/ONB-EWALLET-01-design-spec.md` and be reviewed before T-02 begins.

## Legal & Compliance required: No
The existing Privacy Policy covers payout identifiers (eWallet numbers are payment routing data, not a new category of personal data). The Strategy ruling confirmed: Legal Required N. The eWallet number must not be logged in plaintext anywhere in the application code — this is a security constraint enforced at code review in T-03.

## Security note (from Strategy ruling, 2026-12-13)
- Fields must never be populated from the login `mobileNumber` (REQ-01, REQ-02).
- `autocomplete="off"` on the confirm field (REQ-12, AC-16).
- Mismatch must surface client-side before submit (REQ-07, AC-08).
- Full eWallet number must not be logged or displayed anywhere outside the two input fields.

---

## Definition of done

izinga-onboarding v1.32.0 is live in production. When a driver on the payout settings screen selects eWallet, existing eWallet users see their saved payout number pre-loaded in both fields; new eWallet users see empty fields. No field is ever populated from the login mobile number. If the user edits the primary field, the confirm field clears. Invalid, mismatched, or empty numbers block the save with inline errors. On successful save, `bank.accountId` is stored in `0XXXXXXXXX` format. The Bank Account path and R3000 notice are unchanged. Email Address is no longer a required field; saving with an empty email sends null and does not error; format validation still triggers on non-empty input. The email-optional impact audit placeholder is resolved (updated or removed) before Release Manager gates this version. All 20 ACs pass QA sign-off on UAT. The Code Review returns PASS. The CHANGELOG records v1.32.0.
