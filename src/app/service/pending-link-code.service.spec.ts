import { TestBed } from '@angular/core/testing';
import { PendingLinkCodeService } from './pending-link-code.service';

/**
 * Test suite for PendingLinkCodeService.
 *
 * Uses a fresh Map-based localStorage stub before each test so tests are
 * isolated from one another and from the real localStorage.
 */
describe('PendingLinkCodeService', () => {
  let service: PendingLinkCodeService;
  let lsStore: { [key: string]: string };

  beforeEach(() => {
    // Replace localStorage with a lightweight in-memory stub.
    lsStore = {};
    spyOn(localStorage, 'getItem').and.callFake((key: string) => lsStore[key] ?? null);
    spyOn(localStorage, 'setItem').and.callFake((key: string, value: string) => { lsStore[key] = value; });
    spyOn(localStorage, 'removeItem').and.callFake((key: string) => { delete lsStore[key]; });

    TestBed.configureTestingModule({});
    service = TestBed.inject(PendingLinkCodeService);
  });

  afterEach(() => TestBed.resetTestingModule());

  // ── validate() ─────────────────────────────────────────────────────────────

  it('validate: accepts a valid 5-char alphanumeric code (mixed case)', () => {
    expect(service.validate('abc12')).toBe('ABC12');
  });

  it('validate: accepts an already-uppercase 5-char code', () => {
    expect(service.validate('XYZ99')).toBe('XYZ99');
  });

  it('validate: rejects a 4-char code', () => {
    expect(service.validate('ABCD')).toBeUndefined();
  });

  it('validate: rejects a 6-char code', () => {
    expect(service.validate('ABCDEF')).toBeUndefined();
  });

  it('validate: rejects a code with a hyphen', () => {
    expect(service.validate('AB-12')).toBeUndefined();
  });

  it('validate: rejects an empty string', () => {
    expect(service.validate('')).toBeUndefined();
  });

  it('validate: rejects null', () => {
    expect(service.validate(null)).toBeUndefined();
  });

  it('validate: rejects undefined', () => {
    expect(service.validate(undefined)).toBeUndefined();
  });

  it('validate: rejects a code with an angle-bracket character', () => {
    expect(service.validate('<scri')).toBeUndefined();
  });

  // ── save() — valid codes ────────────────────────────────────────────────────

  it('save: stores a valid code uppercased', () => {
    service.save('abc12');
    const raw = lsStore[PendingLinkCodeService.STORAGE_KEY];
    expect(raw).toBeTruthy();
    const entry = JSON.parse(raw);
    expect(entry.code).toBe('ABC12');
  });

  it('save: sets an expiry ~7 days in the future', () => {
    const before = Date.now();
    service.save('ABC12');
    const after = Date.now();
    const entry = JSON.parse(lsStore[PendingLinkCodeService.STORAGE_KEY]);
    expect(entry.expiresAt).toBeGreaterThanOrEqual(before + PendingLinkCodeService.TTL_MS);
    expect(entry.expiresAt).toBeLessThanOrEqual(after + PendingLinkCodeService.TTL_MS);
  });

  it('save: a newer valid code replaces the stored one', () => {
    service.save('AAAAA');
    service.save('BBBBB');
    expect(service.get()).toBe('BBBBB');
  });

  // ── save() — invalid codes ──────────────────────────────────────────────────

  it('save: does not store a 4-char code', () => {
    service.save('ABCD');
    expect(lsStore[PendingLinkCodeService.STORAGE_KEY]).toBeUndefined();
  });

  it('save: does not store a 6-char code', () => {
    service.save('ABCDEF');
    expect(lsStore[PendingLinkCodeService.STORAGE_KEY]).toBeUndefined();
  });

  it('save: does not store a code with a hyphen', () => {
    service.save('AB-12');
    expect(lsStore[PendingLinkCodeService.STORAGE_KEY]).toBeUndefined();
  });

  it('save: does not store an empty string', () => {
    service.save('');
    expect(lsStore[PendingLinkCodeService.STORAGE_KEY]).toBeUndefined();
  });

  // ── save() — storage errors ─────────────────────────────────────────────────

  it('save: does not throw when localStorage.setItem throws (private mode)', () => {
    (localStorage.setItem as jasmine.Spy).and.throwError('QuotaExceededError');
    expect(() => service.save('ABC12')).not.toThrow();
  });

  // ── get() ───────────────────────────────────────────────────────────────────

  it('get: returns null when nothing is stored', () => {
    expect(service.get()).toBeNull();
  });

  it('get: returns the stored code when valid and not expired', () => {
    service.save('XYZ99');
    expect(service.get()).toBe('XYZ99');
  });

  it('get: returns null and removes the entry when it has expired', () => {
    const expiredEntry = JSON.stringify({ code: 'OLDCD', expiresAt: Date.now() - 1 });
    lsStore[PendingLinkCodeService.STORAGE_KEY] = expiredEntry;
    expect(service.get()).toBeNull();
    expect(lsStore[PendingLinkCodeService.STORAGE_KEY]).toBeUndefined();
  });

  it('get: returns null and removes the entry for garbage JSON', () => {
    lsStore[PendingLinkCodeService.STORAGE_KEY] = '{not valid json';
    expect(service.get()).toBeNull();
    expect(lsStore[PendingLinkCodeService.STORAGE_KEY]).toBeUndefined();
  });

  it('get: returns null and removes the entry for a valid-JSON but structurally wrong object', () => {
    lsStore[PendingLinkCodeService.STORAGE_KEY] = JSON.stringify({ foo: 'bar' });
    expect(service.get()).toBeNull();
    expect(lsStore[PendingLinkCodeService.STORAGE_KEY]).toBeUndefined();
  });

  it('get: returns null when localStorage.getItem throws', () => {
    (localStorage.getItem as jasmine.Spy).and.throwError('SecurityError');
    expect(service.get()).toBeNull();
  });

  // ── clear() ─────────────────────────────────────────────────────────────────

  it('clear: removes the stored entry', () => {
    service.save('ABC12');
    service.clear();
    expect(lsStore[PendingLinkCodeService.STORAGE_KEY]).toBeUndefined();
  });

  it('clear: does not throw when nothing is stored', () => {
    expect(() => service.clear()).not.toThrow();
  });

  it('clear: does not throw when localStorage.removeItem throws', () => {
    (localStorage.removeItem as jasmine.Spy).and.throwError('SecurityError');
    expect(() => service.clear()).not.toThrow();
  });
});
