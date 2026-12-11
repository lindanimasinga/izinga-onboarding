import { Injectable } from '@angular/core';

/** Shape of the value stored under STORAGE_KEY. */
interface PendingEntry {
  code: string;
  expiresAt: number;
}

/**
 * PendingLinkCodeService
 *
 * Captures the `linkCode` query parameter from the earn.izinga.co.za URL
 * (e.g. `https://earn.izinga.co.za/?linkCode=ABC12`) and persists it in
 * localStorage so that the UserUpdateComponent can prefill the cardId field
 * when the user reaches the profile page.
 *
 * Security constraints (binding conditions):
 *  - Only codes matching /^[A-Z0-9]{5}$/i are accepted; everything else is
 *    silently ignored.
 *  - Stored value is always uppercased.
 *  - TTL is 7 days; expired entries are dropped on every read.
 *  - Every localStorage access is wrapped in try/catch so that private-mode /
 *    blocked-storage environments never break the calling component.
 *  - A newer valid linkCode always replaces the stored one.
 *  - pendingLinkCode is cleared only after a SUCCESSFUL POST /linkCode response
 *    (the caller, UserUpdateComponent, is responsible for calling clear()).
 */
@Injectable({
  providedIn: 'root'
})
export class PendingLinkCodeService {

  static readonly STORAGE_KEY = 'pendingLinkCode';
  static readonly TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
  private static readonly CODE_REGEX = /^[A-Z0-9]{5}$/i;

  /**
   * Validate a raw code string.  Returns the uppercased code if valid,
   * undefined otherwise.
   */
  validate(raw: string | null | undefined): string | undefined {
    if (!raw) return undefined;
    return PendingLinkCodeService.CODE_REGEX.test(raw) ? raw.toUpperCase() : undefined;
  }

  /**
   * Persist a valid pending link code.  Invalid codes are ignored entirely —
   * nothing is written and nothing is logged.
   * A newer valid code replaces any existing stored entry.
   */
  save(raw: string | null | undefined): void {
    const code = this.validate(raw);
    if (!code) return;
    const entry: PendingEntry = {
      code,
      expiresAt: Date.now() + PendingLinkCodeService.TTL_MS
    };
    try {
      localStorage.setItem(PendingLinkCodeService.STORAGE_KEY, JSON.stringify(entry));
    } catch {
      // Private mode or storage quota exceeded — silently ignore.
    }
  }

  /**
   * Return the stored pending code if one exists and has not expired.
   * Returns null when the entry is absent, expired, or unparsable.
   * Expired and unparsable entries are removed from storage on every call.
   */
  get(): string | null {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(PendingLinkCodeService.STORAGE_KEY);
    } catch {
      return null;
    }
    if (!raw) return null;

    let entry: PendingEntry | null = null;
    try {
      entry = JSON.parse(raw) as PendingEntry;
    } catch {
      // Garbage JSON — remove and return null.
      this.clear();
      return null;
    }

    // Guard against malformed stored objects.
    if (
      !entry ||
      typeof entry !== 'object' ||
      typeof entry.code !== 'string' ||
      typeof entry.expiresAt !== 'number'
    ) {
      this.clear();
      return null;
    }

    if (Date.now() > entry.expiresAt) {
      this.clear();
      return null;
    }

    return entry.code;
  }

  /**
   * Remove the stored pending code.  Call this after a successful linkCard()
   * response so the hint disappears and the code is not reused.
   */
  clear(): void {
    try {
      localStorage.removeItem(PendingLinkCodeService.STORAGE_KEY);
    } catch {
      // Silently ignore storage errors.
    }
  }
}
