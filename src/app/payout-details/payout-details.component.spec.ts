import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { RouterTestingModule } from '@angular/router/testing';

import { PayoutDetailsComponent } from './payout-details.component';
import { StorageService } from '../service/storage-service.service';
import { AnalyticsService } from '../service/analytics.service';

describe('PayoutDetailsComponent', () => {
  let component: PayoutDetailsComponent;
  let fixture: ComponentFixture<PayoutDetailsComponent>;

  beforeEach(() => {
    const mockStore = { id: 'store-1', name: 'Test Store' } as any;
    const storageSvc = { shopToPayout: mockStore, payouts: [] } as any;
    const analyticsSvc = { logScreenView: () => {}, logEvent: () => {} } as any;

    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      declarations: [PayoutDetailsComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: StorageService, useValue: storageSvc },
        { provide: AnalyticsService, useValue: analyticsSvc }
      ]
    });
    fixture = TestBed.createComponent(PayoutDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // EWALLET-HELP-01 Scope 3 — FIX-02 (3): withdrawal help link in Withdrawal Limits section
  it('FIX-02-3: Withdrawal Limits section contains anchor to /ewallet-help with text "How to withdraw your eWallet payout"', () => {
    const allAnchors: HTMLAnchorElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('a')
    );
    const helpLink = allAnchors.find((a: HTMLAnchorElement) =>
      (a.getAttribute('routerlink') === '/ewallet-help' ||
       a.getAttribute('ng-reflect-router-link') === '/ewallet-help') &&
      a.textContent!.includes('How to withdraw your eWallet payout')
    );
    expect(helpLink)
      .withContext('anchor routing to /ewallet-help with correct withdrawal text must be present')
      .not.toBeNull();
  });

  // EWALLET-HELP-01 Scope 3 — FIX-02 (4): anchor class list has no BS5-only utilities and no inline hex
  it('FIX-02-4: /ewallet-help anchor class list contains no BS5-only utilities and no inline hex colours', () => {
    const allAnchors: HTMLAnchorElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('a')
    );
    const helpLink = allAnchors.find((a: HTMLAnchorElement) =>
      a.getAttribute('routerlink') === '/ewallet-help' ||
      a.getAttribute('ng-reflect-router-link') === '/ewallet-help'
    );
    expect(helpLink).not.toBeNull('the /ewallet-help anchor must exist');

    const classList = Array.from(helpLink!.classList);
    // BS5-only utilities that are no-ops under Bootstrap 4.5.0
    const bs5Only = ['me-', 'ms-', 'ps-', 'pe-', 'gap-', 'fw-', 'fs-', 'g-', 'btn-close'];
    for (const bs5class of bs5Only) {
      const offender = classList.find(c => c.startsWith(bs5class));
      expect(offender)
        .withContext(`class "${offender}" is a BS5-only utility — not valid under Bootstrap 4`)
        .toBeUndefined();
    }

    // No inline hex colours on the element (style attribute check)
    const style = helpLink!.getAttribute('style') || '';
    expect(style).not.toMatch(/#[0-9a-fA-F]{3,6}/);
  });
});
