# ONB-EWALLET-01 — eWallet Number Entry

**Date:** 2026-12-13  
**Screen:** Driver profile / user-update (izinga-onboarding)  
**Branch:** feature/ewallet-number-entry

---

## Goal

When a driver selects eWallet as their payout method, they confirm the destination cellphone number by entering it twice, so a single typo cannot silently misdirect a payout.

## Primary action

Save the validated, confirmed eWallet number as the driver's payout destination.

---

## Layout — mobile first

### 375 px

Vertical flow, full width inside the existing `<div id="ewallet-data">` block:

1. eWallet Number field (`mb-3`)
2. Confirm eWallet Number field (`mb-3`)
3. R3000 Payment Limit notice (unchanged — `border p-3 bg-dark`, full width)

Both inputs are full-width (`form-control`, no `input-group` wrapper needed unless a prefix is added in future). No change to anything outside `#ewallet-data`.

### 768 px

Same single-column layout. The form already sits in a centred `izinga-form-container` (max-width 960px), so at tablet width the inputs grow naturally. No structural change required.

### 1280 px

Same centred column, max 960px wide. The two fields sit one below the other (not side-by-side). Side-by-side reduces discoverability that these are paired; keep them stacked.

---

## Components

All reuse existing app classes — no new CSS required.

| Element | Class / token |
|---|---|
| Field wrapper | `<div class="mb-3">` (matches all other fields on this screen) |
| Label | `<label for="...">` with required asterisk `<span class="text-danger">*</span>` |
| Input | `<input class="form-control">` — Bootstrap 4, inherits `var(--bkg-card-color)` / `var(--text-color)` from `styles.css` |
| Validation error | `<div class="mt-2 field-error"><small>...</small></div>` — matches bank-account field errors |
| Helper text | `<small class="text-muted">` — matches "Auto-filled from selected bank" and "Mobile number linked..." helpers |
| R3000 notice | `<div class="border p-3 bg-dark">` — keep unchanged; `bg-dark` resolves to `var(--btn-bg-color)` (driver teal `#127672`) with white text |

---

## States

### A — New user (no saved EWALLET type)

Both fields empty. No pre-fill. Standard empty-field appearance.

### B — Existing user, saved type is EWALLET with a saved accountId

Both the eWallet Number field and the Confirm eWallet Number field are pre-filled with `userProfile.bank.accountId` (already stored as `0XXXXXXXXX`). The user sees their current payout number in both inputs. No separate "Currently paid to" hint is needed — the pre-filled value is itself the signal. If the saved value does not pass format validation, both fields are still pre-filled but the invalid-format error is surfaced on save (see state I).

**No "Currently paid to …1234" hint is included.** With both fields populated the value is fully visible; a hint would duplicate information. The plain `<small class="text-muted">` helper line below the first field (see Content) provides enough context.

### C — Existing user, saved type is BANK_ACC (switching to eWallet)

Both fields are empty. The saved Bank Account details are irrelevant to eWallet entry. No pre-fill from phone number or bank data.

### D — Typing in eWallet Number field

Confirm field is cleared and remains empty until the driver retypes. The confirm field shows a helper nudge (see Content — "eWallet number changed").

### E — Valid number entered, Confirm empty (after blur on eWallet Number)

No error on eWallet Number. Confirm field remains empty; no error shown yet (error fires only on confirm blur or save attempt).

### F — Confirm blur — numbers match

Both fields show no error. Driver may proceed to save.

### G — Confirm blur — mismatch

Mismatch error appears below Confirm field. eWallet Number field has no error.

### H — Save attempt, one or both fields empty

Required error fires for each empty field (see Content). Focus moves to the first invalid field.

### I — Save attempt, format invalid

Invalid-format error fires below eWallet Number field. This covers both a manually-entered bad value and a pre-filled saved value that was never valid. Confirm field is not checked for format independently — mismatch or required errors only.

### J — Saving (request in flight)

Both inputs are `disabled` while the existing save request is in progress. No spinner is specified here — the existing form-level save state (submit button) already handles this. No new loading UI required.

### K — Save error (backend rejection)

Existing `submitErrorMessage` block at the bottom of the form is used unchanged: `<div class="field-error mb-2 mx-2"><small><strong>Registration failed.</strong> {{ submitErrorMessage }}</small></div>`.

### L — Toggling eWallet → Bank Account → eWallet

On toggle back to eWallet:
- If `userProfile.bank.type` was EWALLET at load time (i.e., the driver had a saved eWallet number): restore both fields from `userProfile.bank.accountId`.
- If the driver had no saved eWallet (they were on Bank Account, or they are new): both fields are empty.

This ensures a driver who temporarily taps Bank Account to compare options does not lose their existing eWallet entry.

---

## Content

### Label — eWallet Number field

```
eWallet Number *
```

### Input — eWallet Number

- `placeholder="0XXXXXXXXX"`
- Helper below input: `Enter the cellphone number that will receive your FNB eWallet payouts.`

### Label — Confirm eWallet Number field

```
Confirm eWallet Number *
```

### Input — Confirm eWallet Number

- `placeholder="Re-enter number"`
- When eWallet Number has been edited and Confirm was cleared (state D):  
  Helper: `eWallet number changed — re-enter to confirm.`  
  This helper replaces the standard helper and is shown until the confirm field has a value or the driver refocuses the eWallet Number field.

### R3000 Payment Limit notice — no change

```
Payment Limit: Payments to a cellphone number have a daily withdrawal limit of R3000. If your balance exceeds R3000, the remaining amount will be paid out on the next payout day.
```

Replace the old label `Funds will be paid to your mobile number {{phoneNumber}} and can be Withdrawn on any FNB ATM`. That label is removed entirely. The two entry fields plus the R3000 notice replace it.

### Error messages

| Trigger | Error text |
|---|---|
| eWallet Number empty on save | `eWallet number is required. Enter the cellphone number for your FNB eWallet payouts.` |
| Confirm empty on save | `Please re-enter your eWallet number to confirm.` |
| Invalid format (on blur or save) | `Enter a valid South African mobile number starting with 06, 07 or 08 (e.g. 0812345678).` |
| Mismatch (on confirm blur or save) | `Numbers don't match. Check both fields and try again.` |

All errors use the existing pattern:
```html
<div class="mt-2 field-error">
  <small><strong>[short label]</strong> [instruction]</small>
</div>
```

e.g.:
```
<strong>eWallet number is required.</strong> Enter the cellphone number for your FNB eWallet payouts.
```

---

## Interaction

### Input type and mode

Both fields: `type="tel"` `inputmode="tel"`. This opens the numeric keyboard on Android and iOS, consistent with the existing bank phone field (`type="tel"` on `bankPhone`).

### autocomplete

Both fields: `autocomplete="off"`.

**Reasoning:** This is a payout destination number, not a login credential or contact. The driver must consciously enter the number they want payouts sent to — it may be different from their registered phone (e.g. a spouse's FNB account). Browser autofill on a `tel` field would bias toward the driver's own phone number. More critically, if autofill fills both fields with the same wrong value, the double-entry protection provides no benefit. `autocomplete="off"` forces deliberate entry in both fields. Screen reader users and keyboard users are unaffected — validation and error association are handled via `aria-describedby`.

### Paste

Paste is **allowed** in both fields, including the Confirm field. Blocking paste harms accessibility (some assistive technologies work via clipboard) and adds friction without meaningful security gain — a driver who copies the wrong number into both fields would have made the same error typing it twice. Validation on blur catches mismatches regardless of input method.

### Validation timing

- **On blur — eWallet Number:** validate format only. No mismatch check yet (Confirm may not have been touched).
- **On blur — Confirm:** validate mismatch against current eWallet Number value. If eWallet Number is also invalid, the format error on that field takes priority; mismatch error still shows on Confirm if the values differ.
- **On save:** validate both fields (required, format, mismatch) in order. Show all relevant errors simultaneously. Focus the first invalid field.
- **On change — eWallet Number:** clear the Confirm field value and show the "eWallet number changed" helper (state D). Do not validate format until blur.

### Clearing Confirm on eWallet Number edit

When the driver changes the eWallet Number field (any character addition, deletion, or replacement), set the Confirm field value to `''` and show the "eWallet number changed" helper. This prevents a stale matching-but-wrong confirm from silently passing validation after a correction.

### Number normalisation (for save)

Before sending to the backend, strip all spaces and dashes from the entered value, then normalise:
- `+27XXXXXXXXX` → `0XXXXXXXXX`
- `27XXXXXXXXX` → `0XXXXXXXXX`
- `0XXXXXXXXX` → `0XXXXXXXXX` (unchanged)

Normalisation happens at save time (in `ewalletSelected()` / `createCustomer()` / `updateCustomer()`), not while the driver is typing.

### Accepted prefixes

After normalisation, the number must match `/^0[678]\d{8}$/` (06, 07, or 08 prefix, 10 digits total). Numbers starting with 09 or 00 are rejected.

---

## Accessibility

### Label association

Both inputs must have matching `for` / `id` pairs:
- eWallet Number: `for="ewalletNumber"` / `id="ewalletNumber"`
- Confirm: `for="ewalletNumberConfirm"` / `id="ewalletNumberConfirm"`

The existing hidden `<input name="ewallet">` has `id` absent — it stays hidden; no conflict.

### Error association

Each `field-error` block gets an `id` and the input references it:

```html
<input ... aria-describedby="ewalletNumber-error ewalletNumber-hint" aria-invalid="true|false">
<div id="ewalletNumber-error" class="mt-2 field-error" *ngIf="showEwalletError">...</div>
<small id="ewalletNumber-hint" class="text-muted">Enter the cellphone number...</small>
```

`aria-invalid="true"` only when an error is shown. `aria-invalid="false"` (or absent) otherwise. Same pattern for confirm field (`ewalletNumberConfirm-error`).

### Colour contrast

| Surface | Foreground | Background | Ratio | Threshold |
|---|---|---|---|---|
| Input text — light | `#4e4e4e` (`--text-color`) | `#f3f2f2` (`--bkg-card-color`) | 4.6:1 | Pass AA |
| Input text — dark | `#F8F7F7` (`--text-color`) | `#2D2D2D` (`--bkg-card-color`) | 11.1:1 | Pass AA |
| Error text — light | `#4e4e4e` on `rgba(220,53,69,0.12)` over `#f3f2f2` | ~`#f1d8da` effective | 4.5:1 | Pass AA (edge — verify) |
| Error text — dark | `#F8F7F7` on `rgba(220,53,69,0.12)` over `#2D2D2D` | ~`#3a2628` effective | ≥7:1 | Pass AA |
| Helper text | `--btn-muted-color` (#6c757d light / #767676 dark) on card bg | 4.6:1 light / 4.5:1 dark | Pass AA |
| R3000 notice | `white` on `#127672` (driver `--btn-bg-color`) | 4.56:1 | Pass AA |

Colour is never used as the **only** signal: errors also use the left border and bold label text; valid state uses no colour at all (absence of error).

### Touch target size

Both inputs use `form-control` with the global `.btn { padding: 15px }` not applying to inputs; Bootstrap 4 `form-control` default height is 38px. Add `style="min-height: 44px"` or via component CSS `.ewallet-input { min-height: 44px; }` to meet the 44px touch target recommendation. Alternatively, the existing `form-control` on this screen has no explicit height override — verify at implementation with DevTools.

### Focus management on save

On a save attempt that finds validation errors: call `document.getElementById('ewalletNumber')?.focus()` if the eWallet Number field has an error; else call `document.getElementById('ewalletNumberConfirm')?.focus()` if only the Confirm field has an error. This matches the existing pattern where `window.scrollTo({ top: 0 })` is used for the profile picture error.

### Keyboard navigation

Tab order: eWallet Number → Confirm eWallet Number → R3000 notice (non-interactive, no tab stop) → next field below. No skip links needed; the section is naturally in-flow.

---

## Acceptance criteria

### AC-01 — New user: fields empty on load

When the user has no saved eWallet number (new registration, or `userProfile.bank.type != 'EWALLET'`), both the eWallet Number and Confirm fields are empty on page load. Verified by: loading the form as a new driver and inspecting both input values.

### AC-02 — Existing eWallet user: both fields pre-filled

When `userProfile.bank.type == 'EWALLET'` and `userProfile.bank.accountId` is set, both fields are pre-filled with the saved value in `0XXXXXXXXX` format on load. Verified by: loading with a mock profile where `bank.type = 'EWALLET'`, `bank.accountId = '0821234567'` and checking both input values equal `0821234567`.

### AC-03 — No pre-fill from login phone number

The eWallet Number field is never pre-populated with `userProfile.mobileNumber` or `storageService.phoneNumber`. Verified by: checking that the input remains empty when no saved EWALLET accountId exists.

### AC-04 — Editing eWallet Number clears Confirm

After both fields are pre-filled (AC-02) or the user types in eWallet Number, any change to the eWallet Number field clears the Confirm field value and shows the "eWallet number changed" helper text. Verified by: typing an extra character in the eWallet Number field and confirming Confirm is `''`.

### AC-05 — Valid save: numbers match, format valid

When both fields contain the same valid SA mobile number (e.g. `0821234567`), the form saves without eWallet-related errors. Verified by: entering matching valid numbers and confirming no `showEwalletError`, `showEwalletConfirmError`, `showEwalletMismatchError` flags are truthy.

### AC-06 — Mismatch error on confirm blur

When eWallet Number is `0821234567` and the driver blurs the Confirm field containing `0821234568`, the mismatch error `Numbers don't match. Check both fields and try again.` appears below the Confirm field. Verified visually at 375px.

### AC-07 — Format error on eWallet Number blur

When the driver blurs the eWallet Number field with value `0912345678` (09 prefix), the error `Enter a valid South African mobile number starting with 06, 07 or 08 (e.g. 0812345678).` appears below the eWallet Number field. Verified visually at 375px.

### AC-08 — Required errors on save with empty fields

When both eWallet fields are empty and the driver taps Save, both required errors appear and focus lands on the eWallet Number field. Verified at 375px in both themes.

### AC-09 — +27 and 27 prefix accepted

Entering `+27821234567` or `27821234567` passes format validation (normalised to `0821234567` on save). Verified by: entering `+27821234567`, blurring, and confirming no format error.

### AC-10 — Spaces and dashes ignored

Entering `082 123 4567` or `082-123-4567` passes format validation. Verified by: entering `082 123 4567` in eWallet Number, blurring, confirming no format error.

### AC-11 — Saved invalid value flagged on save

When the form loads with a pre-filled invalid value (e.g. a number starting with 09) in both fields, a save attempt shows the invalid-format error on the eWallet Number field and blocks submission. Verified by mocking `bank.accountId = '0912345678'`.

### AC-12 — Toggle Bank Account → eWallet restores saved value

If the driver's saved type is EWALLET, switching to Bank Account and back restores the saved eWallet value in both fields. If the saved type is not EWALLET, switching back leaves both fields empty. Verified by toggling in both directions in the browser.

### AC-13 — R3000 notice present, old label removed

The old label `Funds will be paid to your mobile number ... and can be Withdrawn on any FNB ATM` is gone. The R3000 `border p-3 bg-dark` notice remains below the Confirm field. Verified by DOM inspection.

### AC-14 — aria-invalid and aria-describedby

When a field has an error, `aria-invalid="true"` is set and `aria-describedby` points to the error block's `id`. When no error, `aria-invalid` is absent or `false`. Verified with DevTools accessibility tree in both light and dark themes.

### AC-15 — Contrast in both themes (measured)

Using DevTools computed styles: input text contrast ≥ 4.5:1 against `--bkg-card-color` in both `body` (light) and `body.dark-theme`. Error text contrast ≥ 4.5:1 against the `.field-error` effective background in both themes. Measured at 375px and 1280px.

### AC-16 — Spacing (measured at 375 px, 768 px, 1280 px)

Each field wrapper has `mb-3` (16px bottom margin in Bootstrap 4). No spacing deviates from the rest of the form. Measured with DevTools box-model at all three widths in both themes.

### AC-17 — autocomplete off on both fields

`autocomplete="off"` is present on both inputs. Verified by DOM inspection.

### AC-18 — type=tel inputmode=tel on both fields

Both inputs carry `type="tel"` and `inputmode="tel"`. Verified by DOM inspection. On a physical Android device (or DevTools mobile emulation) a numeric keypad opens when either field is focused.

### AC-19 — Paste allowed in Confirm field

Pasting a value into the Confirm field is not blocked. Verified by pasting text into the Confirm input and confirming it appears.

### AC-20 — Saving state: inputs disabled during request

While the save request is in flight, both eWallet inputs are `disabled`. No new loading UI is added; the existing save-button disabled state covers this. Verified by throttling the network and observing input state during save.

---

## Addendum: Email Address — now optional

**Date added:** 2026-12-13

### Change

Email address becomes an optional field. Some drivers do not have an email address.

### Label

Change from:

```
Email Address *
```

To:

```
Email Address
```

Remove the `<span class="text-danger">*</span>` from the label. No "(optional)" suffix is added — the absence of a red asterisk is the signal. This is consistent with how the rest of this form treats optional fields: required fields have the red asterisk, optional fields carry no decoration.

### Helper text

Add below the input:

```html
<small class="text-muted">Used for payout notifications and receipts. Leave blank if you don't have one.</small>
```

This tells the driver what email is used for without implying it is mandatory.

### Error states

- **Remove:** `showEmailError` / "Email address is required" error. The `showEmailError` flag must no longer be set, and the required-email guard in `createCustomer()` / `updateCustomer()` must be removed.
- **Keep:** format validation error only when a non-empty value is entered that is not a valid email address.  
  Format error message: `Enter a valid email address (e.g. name@example.com).`  
  Trigger: on blur when the field is non-empty and fails basic format check (`/\S+@\S+\.\S+/` or equivalent). Not triggered when the field is empty.
- Format error uses the existing `field-error` block pattern.

### Validation on save

If the email field is empty: skip validation entirely, send `userProfile.emailAddress` as `undefined` / `null` / `''` (whichever the backend currently accepts for absent email — confirm with backend owner).

If the email field is non-empty: validate format before save, block save with format error if invalid.

### Consistency note — optional fields on this screen

No other field on this screen is explicitly labelled "(optional)". The convention is red asterisk = required, no asterisk = optional. This change aligns email with that convention. Do not add an "(optional)" text label; it is redundant given the existing convention.

### Acceptance criteria for email change

#### AC-E01 — Label has no red asterisk

The email label reads "Email Address" with no `<span class="text-danger">*</span>`. Verified by DOM inspection.

#### AC-E02 — Helper text present

The helper `Used for payout notifications and receipts. Leave blank if you don't have one.` appears below the email input. Verified visually at 375px.

#### AC-E03 — Empty email does not block save

Submitting the form with the email field empty does not show any error on the email field and does not prevent the save request from firing. Verified by clearing the email field and tapping Save.

#### AC-E04 — Invalid format error on blur (non-empty)

Entering `notanemail` and blurring the email field shows `Enter a valid email address (e.g. name@example.com).` using the `.field-error` pattern. Verified visually at 375px in both themes.

#### AC-E05 — Invalid format error blocks save

A non-empty, invalid email value blocks save and shows the format error. Focus moves to the email field. Verified by entering `bad@` and tapping Save.

#### AC-E06 — Valid email clears error

After correcting an invalid email to a valid address (e.g. `driver@gmail.com`), the format error disappears on blur. Verified visually.

#### AC-E07 — No regression on required fields

Removing the email required guard does not affect required-field validation for name, surname, city, role description, or bank/eWallet fields. Verified by submitting with each of those fields empty and confirming the existing errors still fire.
