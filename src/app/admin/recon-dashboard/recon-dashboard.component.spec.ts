import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { of, throwError } from 'rxjs';

import { ReconDashboardComponent } from './recon-dashboard.component';
import { ReconPayoutService } from '../../service/recon-payout.service';
import { PayoutBundle } from '../../model/recon/payout-bundle';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const makeReconPayout = (overrides: Partial<any> = {}): any => ({
  id: 'p1',
  bundleId: 'b1',
  toId: 'u1',
  toName: 'Test User',
  toType: 'CHEQUE',
  toBankName: 'FNB',
  toAccountNumber: '123',
  toBranchCode: '250655',
  fromReference: 'ref',
  toReference: 'ref',
  orders: [],
  payoutStage: 'PENDING',
  paid: false,
  total: 100,
  commissionAmount: 50,
  emailSent: false,
  tag: {},
  date: new Date('2024-01-01'),
  ...overrides
});

const makeBundle = (payouts: any[], overrides: Partial<PayoutBundle> = {}): PayoutBundle => ({
  id: 'b1',
  date: new Date('2024-01-01'),
  tag: {},
  type: 'AMBASSADOR',
  payouts,
  createdBy: 'admin',
  payoutTotalAmount: payouts.reduce((s: number, p: any) => s + (p.total ?? 0), 0),
  numberOfPayouts: payouts.length,
  ...overrides
});

// ---------------------------------------------------------------------------
// Suite 1: CSV confirm/cancel state machine (Shop + Messenger)
// ---------------------------------------------------------------------------

describe('ReconDashboardComponent — CSV confirm/cancel state machine', () => {
  let component: ReconDashboardComponent;
  let fixture: ComponentFixture<ReconDashboardComponent>;
  let reconServiceSpy: jasmine.SpyObj<ReconPayoutService>;

  beforeEach(async () => {
    reconServiceSpy = jasmine.createSpyObj('ReconPayoutService', [
      'getPayoutBundles',
      'getAmbassadorPayoutBundle',
      'getReferralPartnerPayoutBundle',
      'triggerShopCsvDownload',
      'triggerMessengerCsvDownload',
      'triggerAmbassadorCsvDownload',
      'triggerReferralPartnerCsvDownload',
      'patchShopPayoutBundle',
      'patchMessengerPayoutBundle',
      'patchAmbassadorPayoutBundle',
      'patchReferralPartnerPayoutBundle'
    ]);

    reconServiceSpy.getPayoutBundles.and.returnValue(of([]));
    reconServiceSpy.getAmbassadorPayoutBundle.and.returnValue(of(makeBundle([])));
    reconServiceSpy.getReferralPartnerPayoutBundle.and.returnValue(of(makeBundle([], { type: 'REFERRAL_PARTNER' })));

    await TestBed.configureTestingModule({
      declarations: [ReconDashboardComponent],
      imports: [RouterTestingModule],
      providers: [{ provide: ReconPayoutService, useValue: reconServiceSpy }]
    }).compileComponents();

    fixture = TestBed.createComponent(ReconDashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('requestCsvDownload()', () => {
    it('sets pendingCsvType to "shop" without calling the service', () => {
      component.requestCsvDownload('shop');
      expect(component.pendingCsvType).toBe('shop');
      expect(reconServiceSpy.triggerShopCsvDownload).not.toHaveBeenCalled();
    });

    it('sets pendingCsvType to "messenger" without calling the service', () => {
      component.requestCsvDownload('messenger');
      expect(component.pendingCsvType).toBe('messenger');
      expect(reconServiceSpy.triggerMessengerCsvDownload).not.toHaveBeenCalled();
    });

    it('sets pendingCsvType to "ambassador" without calling the service', () => {
      component.requestCsvDownload('ambassador');
      expect(component.pendingCsvType).toBe('ambassador');
      expect(reconServiceSpy.triggerAmbassadorCsvDownload).not.toHaveBeenCalled();
    });

    it('sets pendingCsvType to "referral" without calling the service', () => {
      component.requestCsvDownload('referral');
      expect(component.pendingCsvType).toBe('referral');
      expect(reconServiceSpy.triggerReferralPartnerCsvDownload).not.toHaveBeenCalled();
    });
  });

  describe('cancelCsvDownload()', () => {
    it('clears pendingCsvType for shop and does NOT call the service', () => {
      component.pendingCsvType = 'shop';
      component.cancelCsvDownload();
      expect(component.pendingCsvType).toBeNull();
      expect(reconServiceSpy.triggerShopCsvDownload).not.toHaveBeenCalled();
    });

    it('clears pendingCsvType for ambassador and does NOT call the service', () => {
      component.pendingCsvType = 'ambassador';
      component.cancelCsvDownload();
      expect(component.pendingCsvType).toBeNull();
      expect(reconServiceSpy.triggerAmbassadorCsvDownload).not.toHaveBeenCalled();
    });

    it('clears pendingCsvType for referral and does NOT call the service', () => {
      component.pendingCsvType = 'referral';
      component.cancelCsvDownload();
      expect(component.pendingCsvType).toBeNull();
      expect(reconServiceSpy.triggerReferralPartnerCsvDownload).not.toHaveBeenCalled();
    });
  });

  describe('confirmCsvDownload()', () => {
    it('calls triggerShopCsvDownload when pendingCsvType is "shop" and clears it', () => {
      reconServiceSpy.triggerShopCsvDownload.and.returnValue(of(undefined));
      component.pendingCsvType = 'shop';
      component.confirmCsvDownload();
      expect(reconServiceSpy.triggerShopCsvDownload).toHaveBeenCalledTimes(1);
      expect(component.pendingCsvType).toBeNull();
    });

    it('calls triggerMessengerCsvDownload when pendingCsvType is "messenger" and clears it', () => {
      reconServiceSpy.triggerMessengerCsvDownload.and.returnValue(of(undefined));
      component.pendingCsvType = 'messenger';
      component.confirmCsvDownload();
      expect(reconServiceSpy.triggerMessengerCsvDownload).toHaveBeenCalledTimes(1);
      expect(component.pendingCsvType).toBeNull();
    });

    it('calls triggerAmbassadorCsvDownload when pendingCsvType is "ambassador" and clears it', () => {
      reconServiceSpy.triggerAmbassadorCsvDownload.and.returnValue(of(undefined));
      component.pendingCsvType = 'ambassador';
      component.confirmCsvDownload();
      expect(reconServiceSpy.triggerAmbassadorCsvDownload).toHaveBeenCalledTimes(1);
      expect(component.pendingCsvType).toBeNull();
    });

    it('calls triggerReferralPartnerCsvDownload when pendingCsvType is "referral" and clears it', () => {
      reconServiceSpy.triggerReferralPartnerCsvDownload.and.returnValue(of(undefined));
      component.pendingCsvType = 'referral';
      component.confirmCsvDownload();
      expect(reconServiceSpy.triggerReferralPartnerCsvDownload).toHaveBeenCalledTimes(1);
      expect(component.pendingCsvType).toBeNull();
    });

    it('does NOT call any CSV service when pendingCsvType is null', () => {
      component.pendingCsvType = null;
      component.confirmCsvDownload();
      expect(reconServiceSpy.triggerShopCsvDownload).not.toHaveBeenCalled();
      expect(reconServiceSpy.triggerMessengerCsvDownload).not.toHaveBeenCalled();
      expect(reconServiceSpy.triggerAmbassadorCsvDownload).not.toHaveBeenCalled();
      expect(reconServiceSpy.triggerReferralPartnerCsvDownload).not.toHaveBeenCalled();
    });
  });
});

// ---------------------------------------------------------------------------
// Suite 2: Ambassador and Referral Partner — full action sections
// ---------------------------------------------------------------------------

describe('ReconDashboardComponent — Ambassador and Referral Partner action sections', () => {
  let component: ReconDashboardComponent;
  let fixture: ComponentFixture<ReconDashboardComponent>;
  let reconServiceSpy: jasmine.SpyObj<ReconPayoutService>;

  beforeEach(async () => {
    reconServiceSpy = jasmine.createSpyObj('ReconPayoutService', [
      'getPayoutBundles',
      'getAmbassadorPayoutBundle',
      'getReferralPartnerPayoutBundle',
      'triggerShopCsvDownload',
      'triggerMessengerCsvDownload',
      'triggerAmbassadorCsvDownload',
      'triggerReferralPartnerCsvDownload',
      'patchShopPayoutBundle',
      'patchMessengerPayoutBundle',
      'patchAmbassadorPayoutBundle',
      'patchReferralPartnerPayoutBundle'
    ]);

    reconServiceSpy.getPayoutBundles.and.returnValue(of([]));
    reconServiceSpy.getAmbassadorPayoutBundle.and.returnValue(of(makeBundle([])));
    reconServiceSpy.getReferralPartnerPayoutBundle.and.returnValue(of(makeBundle([], { type: 'REFERRAL_PARTNER' })));

    await TestBed.configureTestingModule({
      declarations: [ReconDashboardComponent],
      imports: [RouterTestingModule],
      providers: [{ provide: ReconPayoutService, useValue: reconServiceSpy }]
    }).compileComponents();

    fixture = TestBed.createComponent(ReconDashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  // -----------------------------------------------------------------------
  // loadAmbassadorPayouts() — dedicated bundle endpoint
  // -----------------------------------------------------------------------

  describe('loadAmbassadorPayouts()', () => {
    it('calls getAmbassadorPayoutBundle() — not getPayoutBundles', () => {
      reconServiceSpy.getAmbassadorPayoutBundle.calls.reset();
      reconServiceSpy.getAmbassadorPayoutBundle.and.returnValue(of(makeBundle([])));

      component.loadAmbassadorPayouts();

      expect(reconServiceSpy.getAmbassadorPayoutBundle).toHaveBeenCalledTimes(1);
      expect(reconServiceSpy.getPayoutBundles).not.toHaveBeenCalledWith('AMBASSADOR' as any, jasmine.anything(), jasmine.anything());
    });

    it('groups bundle.payouts by payoutStage', () => {
      const payouts = [
        makeReconPayout({ payoutStage: 'PENDING', commissionAmount: 50 }),
        makeReconPayout({ id: 'p2', payoutStage: 'PENDING', commissionAmount: 75 }),
        makeReconPayout({ id: 'p3', payoutStage: 'COMPLETED', commissionAmount: 30 })
      ];
      reconServiceSpy.getAmbassadorPayoutBundle.and.returnValue(of(makeBundle(payouts)));

      component.loadAmbassadorPayouts();

      expect(component.ambassadorGroupedPayouts['PENDING'].length).toBe(2);
      expect(component.ambassadorGroupedPayouts['COMPLETED'].length).toBe(1);
      expect(component.isLoadingAmbassador).toBeFalse();
    });

    it('handles empty bundle.payouts without throwing', () => {
      reconServiceSpy.getAmbassadorPayoutBundle.and.returnValue(of(makeBundle([])));

      component.loadAmbassadorPayouts();

      expect(Object.keys(component.ambassadorGroupedPayouts).length).toBe(0);
      expect(component.isLoadingAmbassador).toBeFalse();
    });

    it('sets ambassadorError and clears isLoadingAmbassador on API error', () => {
      reconServiceSpy.getAmbassadorPayoutBundle.and.returnValue(throwError(() => new Error('net')));

      component.loadAmbassadorPayouts();

      expect(component.ambassadorError).toBeTruthy();
      expect(component.isLoadingAmbassador).toBeFalse();
    });
  });

  // -----------------------------------------------------------------------
  // loadReferralPayouts() — dedicated bundle endpoint
  // -----------------------------------------------------------------------

  describe('loadReferralPayouts()', () => {
    it('calls getReferralPartnerPayoutBundle() — not getPayoutBundles', () => {
      reconServiceSpy.getReferralPartnerPayoutBundle.calls.reset();
      reconServiceSpy.getReferralPartnerPayoutBundle.and.returnValue(
        of(makeBundle([], { type: 'REFERRAL_PARTNER' }))
      );

      component.loadReferralPayouts();

      expect(reconServiceSpy.getReferralPartnerPayoutBundle).toHaveBeenCalledTimes(1);
      expect(reconServiceSpy.getPayoutBundles).not.toHaveBeenCalledWith('REFERRAL_PARTNER' as any, jasmine.anything(), jasmine.anything());
    });

    it('groups bundle.payouts by payoutStage', () => {
      const payouts = [
        makeReconPayout({ payoutStage: 'PROCESSING', commissionAmount: 200 }),
        makeReconPayout({ id: 'p2', payoutStage: 'COMPLETED', commissionAmount: 150 })
      ];
      reconServiceSpy.getReferralPartnerPayoutBundle.and.returnValue(
        of(makeBundle(payouts, { type: 'REFERRAL_PARTNER' }))
      );

      component.loadReferralPayouts();

      expect(component.referralGroupedPayouts['PROCESSING'].length).toBe(1);
      expect(component.referralGroupedPayouts['COMPLETED'].length).toBe(1);
      expect(component.isLoadingReferral).toBeFalse();
    });

    it('sets referralError and clears isLoadingReferral on API error', () => {
      reconServiceSpy.getReferralPartnerPayoutBundle.and.returnValue(throwError(() => new Error('net')));

      component.loadReferralPayouts();

      expect(component.referralError).toBeTruthy();
      expect(component.isLoadingReferral).toBeFalse();
    });
  });

  // -----------------------------------------------------------------------
  // updateAmbassadorPayouts() — mark-paid submit flow
  // -----------------------------------------------------------------------

  describe('updateAmbassadorPayouts()', () => {
    it('calls patchAmbassadorPayoutBundle with correct bundleId and type, then reloads', () => {
      const payouts = [
        makeReconPayout({ bundleId: 'b99', paid: true }),
        makeReconPayout({ id: 'p2', bundleId: 'b99', paid: false })
      ];
      reconServiceSpy.patchAmbassadorPayoutBundle.and.returnValue(of(undefined));
      reconServiceSpy.getAmbassadorPayoutBundle.and.returnValue(of(makeBundle([])));

      component.updateAmbassadorPayouts(payouts);

      expect(reconServiceSpy.patchAmbassadorPayoutBundle).toHaveBeenCalledTimes(1);
      const args = reconServiceSpy.patchAmbassadorPayoutBundle.calls.first().args[0];
      expect(args.bundleId).toBe('b99');
      expect(args.payoutItemResults[0].type).toBe('AMBASSADOR');
      expect(args.payoutItemResults[1].paid).toBeFalse();
    });

    it('clears ambassadorSubmitInProgress on success', () => {
      const payouts = [makeReconPayout()];
      reconServiceSpy.patchAmbassadorPayoutBundle.and.returnValue(of(undefined));
      reconServiceSpy.getAmbassadorPayoutBundle.and.returnValue(of(makeBundle([])));

      component.updateAmbassadorPayouts(payouts);

      expect(component.ambassadorSubmitInProgress).toBeFalse();
    });

    it('clears ambassadorSubmitInProgress and alerts on API error', () => {
      spyOn(window, 'alert');
      const payouts = [makeReconPayout()];
      reconServiceSpy.patchAmbassadorPayoutBundle.and.returnValue(throwError(() => new Error('err')));

      component.updateAmbassadorPayouts(payouts);

      expect(component.ambassadorSubmitInProgress).toBeFalse();
      expect(window.alert).toHaveBeenCalled();
    });

    it('is idempotent: a second call while in progress does not call the service again', () => {
      // Set in-progress manually — simulates a slow first call
      component.ambassadorSubmitInProgress = true;
      const payouts = [makeReconPayout()];

      component.updateAmbassadorPayouts(payouts);

      expect(reconServiceSpy.patchAmbassadorPayoutBundle).not.toHaveBeenCalled();
    });
  });

  // -----------------------------------------------------------------------
  // updateReferralPayouts() — mark-paid submit flow
  // -----------------------------------------------------------------------

  describe('updateReferralPayouts()', () => {
    it('calls patchReferralPartnerPayoutBundle with correct bundleId and type, then reloads', () => {
      const payouts = [makeReconPayout({ bundleId: 'br1', paid: true })];
      reconServiceSpy.patchReferralPartnerPayoutBundle.and.returnValue(of(undefined));
      reconServiceSpy.getReferralPartnerPayoutBundle.and.returnValue(
        of(makeBundle([], { type: 'REFERRAL_PARTNER' }))
      );

      component.updateReferralPayouts(payouts);

      expect(reconServiceSpy.patchReferralPartnerPayoutBundle).toHaveBeenCalledTimes(1);
      const args = reconServiceSpy.patchReferralPartnerPayoutBundle.calls.first().args[0];
      expect(args.bundleId).toBe('br1');
      expect(args.payoutItemResults[0].type).toBe('REFERRAL_PARTNER');
    });

    it('clears referralSubmitInProgress on success', () => {
      const payouts = [makeReconPayout()];
      reconServiceSpy.patchReferralPartnerPayoutBundle.and.returnValue(of(undefined));
      reconServiceSpy.getReferralPartnerPayoutBundle.and.returnValue(
        of(makeBundle([], { type: 'REFERRAL_PARTNER' }))
      );

      component.updateReferralPayouts(payouts);

      expect(component.referralSubmitInProgress).toBeFalse();
    });

    it('clears referralSubmitInProgress and alerts on API error', () => {
      spyOn(window, 'alert');
      const payouts = [makeReconPayout()];
      reconServiceSpy.patchReferralPartnerPayoutBundle.and.returnValue(throwError(() => new Error('err')));

      component.updateReferralPayouts(payouts);

      expect(component.referralSubmitInProgress).toBeFalse();
      expect(window.alert).toHaveBeenCalled();
    });

    it('is idempotent: a second call while in progress does not call the service again', () => {
      component.referralSubmitInProgress = true;
      const payouts = [makeReconPayout()];

      component.updateReferralPayouts(payouts);

      expect(reconServiceSpy.patchReferralPartnerPayoutBundle).not.toHaveBeenCalled();
    });
  });

  // -----------------------------------------------------------------------
  // onDayChange() triggers all four loaders with correct endpoints
  // -----------------------------------------------------------------------

  describe('onDayChange()', () => {
    it('calls getPayoutBundles for SHOP and MESSENGER, dedicated endpoints for AMBASSADOR and REFERRAL_PARTNER', () => {
      reconServiceSpy.getPayoutBundles.calls.reset();
      reconServiceSpy.getAmbassadorPayoutBundle.calls.reset();
      reconServiceSpy.getReferralPartnerPayoutBundle.calls.reset();
      reconServiceSpy.getPayoutBundles.and.returnValue(of([]));
      reconServiceSpy.getAmbassadorPayoutBundle.and.returnValue(of(makeBundle([])));
      reconServiceSpy.getReferralPartnerPayoutBundle.and.returnValue(
        of(makeBundle([], { type: 'REFERRAL_PARTNER' }))
      );

      component.onDayChange();

      const types = reconServiceSpy.getPayoutBundles.calls.allArgs().map((a: any[]) => a[0]);
      expect(types).toContain('SHOP');
      expect(types).toContain('MESSENGER');
      expect(types).not.toContain('AMBASSADOR');
      expect(types).not.toContain('REFERRAL_PARTNER');
      expect(reconServiceSpy.getAmbassadorPayoutBundle).toHaveBeenCalledTimes(1);
      expect(reconServiceSpy.getReferralPartnerPayoutBundle).toHaveBeenCalledTimes(1);
    });
  });

  // -----------------------------------------------------------------------
  // Helper: commissionTotal / getTotalCommission
  // -----------------------------------------------------------------------

  describe('commissionTotal()', () => {
    it('sums commissionAmount across all payouts', () => {
      const payouts = [
        makeReconPayout({ commissionAmount: 100 }),
        makeReconPayout({ commissionAmount: 250 }),
        makeReconPayout({ commissionAmount: 50 })
      ];
      expect(component.commissionTotal(payouts)).toBe(400);
    });

    it('treats undefined commissionAmount as zero', () => {
      const payouts = [makeReconPayout({ commissionAmount: undefined }), makeReconPayout({ commissionAmount: 100 })];
      expect(component.commissionTotal(payouts)).toBe(100);
    });
  });

  describe('getTotalCommission()', () => {
    it('sums commission across all stages in the grouped map', () => {
      component.ambassadorGroupedPayouts = {
        PENDING: [makeReconPayout({ commissionAmount: 100 })],
        COMPLETED: [makeReconPayout({ commissionAmount: 200 })]
      };
      expect(component.getTotalCommission(component.ambassadorGroupedPayouts)).toBe(300);
    });
  });

  // -----------------------------------------------------------------------
  // Section collapse toggles
  // -----------------------------------------------------------------------

  describe('section collapse toggles', () => {
    it('toggleAmbassadorSection() flips ambassadorSectionCollapsed', () => {
      expect(component.ambassadorSectionCollapsed).toBeFalse();
      component.toggleAmbassadorSection();
      expect(component.ambassadorSectionCollapsed).toBeTrue();
      component.toggleAmbassadorSection();
      expect(component.ambassadorSectionCollapsed).toBeFalse();
    });

    it('toggleReferralSection() flips referralSectionCollapsed', () => {
      expect(component.referralSectionCollapsed).toBeFalse();
      component.toggleReferralSection();
      expect(component.referralSectionCollapsed).toBeTrue();
      component.toggleReferralSection();
      expect(component.referralSectionCollapsed).toBeFalse();
    });
  });

  // -----------------------------------------------------------------------
  // getStatusBadgeClass() — iZinga token-based badge classes
  // -----------------------------------------------------------------------

  describe('getStatusBadgeClass()', () => {
    it('returns badge-status-pending for PENDING', () => {
      expect(component.getStatusBadgeClass('PENDING')).toBe('badge badge-status-pending');
    });

    it('returns badge-status-processing for PROCESSING', () => {
      expect(component.getStatusBadgeClass('PROCESSING')).toBe('badge badge-status-processing');
    });

    it('returns badge-status-completed for COMPLETED', () => {
      expect(component.getStatusBadgeClass('COMPLETED')).toBe('badge badge-status-completed');
    });

    it('returns badge-status-voided for VOIDED', () => {
      expect(component.getStatusBadgeClass('VOIDED')).toBe('badge badge-status-voided');
    });

    it('returns badge-status-default for unknown stage', () => {
      expect(component.getStatusBadgeClass('UNKNOWN')).toBe('badge badge-status-default');
    });

    it('returns badge-status-default for empty string', () => {
      expect(component.getStatusBadgeClass('')).toBe('badge badge-status-default');
    });
  });

  // -----------------------------------------------------------------------
  // markAllPayments() — shared helper
  // -----------------------------------------------------------------------

  describe('markAllPayments()', () => {
    it('toggles paid flag on every payout in the array', () => {
      const payouts = [
        makeReconPayout({ paid: false }),
        makeReconPayout({ id: 'p2', paid: false })
      ];
      component.markAllPayments(payouts);
      expect(payouts[0].paid).toBeTrue();
      expect(payouts[1].paid).toBeTrue();
    });

    it('toggles paid=true → false when all were already paid', () => {
      const payouts = [makeReconPayout({ paid: true })];
      component.markAllPayments(payouts);
      expect(payouts[0].paid).toBeFalse();
    });

    it('skips R0.00 rows — does not toggle their paid flag', () => {
      const zeroPayout = makeReconPayout({ paid: false, total: 0, commissionAmount: 0 });
      const normalPayout = makeReconPayout({ id: 'p2', paid: false, total: 100 });
      component.markAllPayments([zeroPayout, normalPayout]);
      expect(zeroPayout.paid).toBeFalse();
      expect(normalPayout.paid).toBeTrue();
    });
  });
});

// ---------------------------------------------------------------------------
// Suite 3: UI-001 — Submit Results modal guard + UX helper methods
// ---------------------------------------------------------------------------

describe('ReconDashboardComponent — UI-001 Submit Results modal guard', () => {
  let component: ReconDashboardComponent;
  let fixture: ComponentFixture<ReconDashboardComponent>;
  let reconServiceSpy: jasmine.SpyObj<ReconPayoutService>;

  beforeEach(async () => {
    reconServiceSpy = jasmine.createSpyObj('ReconPayoutService', [
      'getPayoutBundles',
      'getAmbassadorPayoutBundle',
      'getReferralPartnerPayoutBundle',
      'triggerShopCsvDownload',
      'triggerMessengerCsvDownload',
      'triggerAmbassadorCsvDownload',
      'triggerReferralPartnerCsvDownload',
      'patchShopPayoutBundle',
      'patchMessengerPayoutBundle',
      'patchAmbassadorPayoutBundle',
      'patchReferralPartnerPayoutBundle'
    ]);

    reconServiceSpy.getPayoutBundles.and.returnValue(of([]));
    reconServiceSpy.getAmbassadorPayoutBundle.and.returnValue(of(makeBundle([])));
    reconServiceSpy.getReferralPartnerPayoutBundle.and.returnValue(of(makeBundle([], { type: 'REFERRAL_PARTNER' })));

    await TestBed.configureTestingModule({
      declarations: [ReconDashboardComponent],
      imports: [RouterTestingModule],
      providers: [{ provide: ReconPayoutService, useValue: reconServiceSpy }]
    }).compileComponents();

    fixture = TestBed.createComponent(ReconDashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  describe('requestSubmitResults()', () => {
    it('sets pendingSubmitType and pendingSubmitPayouts without calling the service', () => {
      const payouts = [makeReconPayout()];
      component.requestSubmitResults('shop', payouts);
      expect(component.pendingSubmitType).toBe('shop');
      expect(component.pendingSubmitPayouts).toBe(payouts);
      expect(reconServiceSpy.patchShopPayoutBundle).not.toHaveBeenCalled();
    });

    it('sets pendingSubmitType for messenger', () => {
      component.requestSubmitResults('messenger', []);
      expect(component.pendingSubmitType).toBe('messenger');
    });

    it('sets pendingSubmitType for ambassador', () => {
      component.requestSubmitResults('ambassador', []);
      expect(component.pendingSubmitType).toBe('ambassador');
    });

    it('sets pendingSubmitType for referral', () => {
      component.requestSubmitResults('referral', []);
      expect(component.pendingSubmitType).toBe('referral');
    });
  });

  describe('cancelSubmitResults()', () => {
    it('clears pendingSubmitType and pendingSubmitPayouts without calling the service', () => {
      component.pendingSubmitType = 'shop';
      component.pendingSubmitPayouts = [makeReconPayout()];
      component.cancelSubmitResults();
      expect(component.pendingSubmitType).toBeNull();
      expect(component.pendingSubmitPayouts.length).toBe(0);
      expect(reconServiceSpy.patchShopPayoutBundle).not.toHaveBeenCalled();
    });
  });

  describe('confirmSubmitResults()', () => {
    it('calls updateShopPayouts when pendingSubmitType is "shop" and clears state', () => {
      const payouts = [makeReconPayout({ bundleId: 'b1' })];
      reconServiceSpy.patchShopPayoutBundle.and.returnValue(of(undefined));
      reconServiceSpy.getPayoutBundles.and.returnValue(of([]));

      component.pendingSubmitType = 'shop';
      component.pendingSubmitPayouts = payouts;
      component.confirmSubmitResults();

      expect(reconServiceSpy.patchShopPayoutBundle).toHaveBeenCalledTimes(1);
      expect(component.pendingSubmitType).toBeNull();
      expect(component.pendingSubmitPayouts.length).toBe(0);
    });

    it('calls patchMessengerPayoutBundle when pendingSubmitType is "messenger"', () => {
      const payouts = [makeReconPayout({ bundleId: 'b2' })];
      reconServiceSpy.patchMessengerPayoutBundle.and.returnValue(of(undefined));
      reconServiceSpy.getPayoutBundles.and.returnValue(of([]));

      component.pendingSubmitType = 'messenger';
      component.pendingSubmitPayouts = payouts;
      component.confirmSubmitResults();

      expect(reconServiceSpy.patchMessengerPayoutBundle).toHaveBeenCalledTimes(1);
      expect(component.pendingSubmitType).toBeNull();
    });

    it('calls patchAmbassadorPayoutBundle when pendingSubmitType is "ambassador"', () => {
      const payouts = [makeReconPayout({ bundleId: 'b3' })];
      reconServiceSpy.patchAmbassadorPayoutBundle.and.returnValue(of(undefined));
      reconServiceSpy.getAmbassadorPayoutBundle.and.returnValue(of(makeBundle([])));

      component.pendingSubmitType = 'ambassador';
      component.pendingSubmitPayouts = payouts;
      component.confirmSubmitResults();

      expect(reconServiceSpy.patchAmbassadorPayoutBundle).toHaveBeenCalledTimes(1);
      expect(component.pendingSubmitType).toBeNull();
    });

    it('calls patchReferralPartnerPayoutBundle when pendingSubmitType is "referral"', () => {
      const payouts = [makeReconPayout({ bundleId: 'b4' })];
      reconServiceSpy.patchReferralPartnerPayoutBundle.and.returnValue(of(undefined));
      reconServiceSpy.getReferralPartnerPayoutBundle.and.returnValue(of(makeBundle([], { type: 'REFERRAL_PARTNER' })));

      component.pendingSubmitType = 'referral';
      component.pendingSubmitPayouts = payouts;
      component.confirmSubmitResults();

      expect(reconServiceSpy.patchReferralPartnerPayoutBundle).toHaveBeenCalledTimes(1);
      expect(component.pendingSubmitType).toBeNull();
    });

    it('does nothing when pendingSubmitType is null', () => {
      component.pendingSubmitType = null;
      component.pendingSubmitPayouts = [];
      component.confirmSubmitResults();
      expect(reconServiceSpy.patchShopPayoutBundle).not.toHaveBeenCalled();
      expect(reconServiceSpy.patchMessengerPayoutBundle).not.toHaveBeenCalled();
      expect(reconServiceSpy.patchAmbassadorPayoutBundle).not.toHaveBeenCalled();
      expect(reconServiceSpy.patchReferralPartnerPayoutBundle).not.toHaveBeenCalled();
    });
  });

  describe('pendingSubmitPaidCount and pendingSubmitUnpaidCount getters', () => {
    it('pendingSubmitPaidCount counts paid=true entries', () => {
      component.pendingSubmitPayouts = [
        makeReconPayout({ paid: true }),
        makeReconPayout({ id: 'p2', paid: true }),
        makeReconPayout({ id: 'p3', paid: false })
      ];
      expect(component.pendingSubmitPaidCount).toBe(2);
    });

    it('pendingSubmitUnpaidCount counts paid=false entries', () => {
      component.pendingSubmitPayouts = [
        makeReconPayout({ paid: true }),
        makeReconPayout({ id: 'p2', paid: false }),
        makeReconPayout({ id: 'p3', paid: false })
      ];
      expect(component.pendingSubmitUnpaidCount).toBe(2);
    });

    it('both return 0 on empty array', () => {
      component.pendingSubmitPayouts = [];
      expect(component.pendingSubmitPaidCount).toBe(0);
      expect(component.pendingSubmitUnpaidCount).toBe(0);
    });
  });

  describe('getPendingCsvCount()', () => {
    it('returns PENDING shop count when pendingCsvType is "shop"', () => {
      component.shopGroupedPayouts = {
        PENDING: [makeReconPayout(), makeReconPayout({ id: 'p2' })],
        PROCESSING: [makeReconPayout({ id: 'p3', payoutStage: 'PROCESSING' })]
      };
      component.pendingCsvType = 'shop';
      expect(component.getPendingCsvCount()).toBe(2);
    });

    it('returns PENDING messenger count when pendingCsvType is "messenger"', () => {
      component.userGroupedPayouts = {
        PENDING: [makeReconPayout()]
      };
      component.pendingCsvType = 'messenger';
      expect(component.getPendingCsvCount()).toBe(1);
    });

    it('returns PENDING ambassador count when pendingCsvType is "ambassador"', () => {
      component.ambassadorGroupedPayouts = {
        PENDING: [makeReconPayout(), makeReconPayout({ id: 'p2' }), makeReconPayout({ id: 'p3' })]
      };
      component.pendingCsvType = 'ambassador';
      expect(component.getPendingCsvCount()).toBe(3);
    });

    it('returns PENDING referral count when pendingCsvType is "referral"', () => {
      component.referralGroupedPayouts = { PENDING: [] };
      component.pendingCsvType = 'referral';
      expect(component.getPendingCsvCount()).toBe(0);
    });

    it('returns 0 when pendingCsvType is null', () => {
      component.pendingCsvType = null;
      expect(component.getPendingCsvCount()).toBe(0);
    });
  });
});

// ---------------------------------------------------------------------------
// Suite 4: UI-001 — UX helper methods
// ---------------------------------------------------------------------------

describe('ReconDashboardComponent — UI-001 UX helper methods', () => {
  let component: ReconDashboardComponent;
  let fixture: ComponentFixture<ReconDashboardComponent>;
  let reconServiceSpy: jasmine.SpyObj<ReconPayoutService>;

  beforeEach(async () => {
    reconServiceSpy = jasmine.createSpyObj('ReconPayoutService', [
      'getPayoutBundles',
      'getAmbassadorPayoutBundle',
      'getReferralPartnerPayoutBundle',
      'triggerShopCsvDownload',
      'triggerMessengerCsvDownload',
      'triggerAmbassadorCsvDownload',
      'triggerReferralPartnerCsvDownload',
      'patchShopPayoutBundle',
      'patchMessengerPayoutBundle',
      'patchAmbassadorPayoutBundle',
      'patchReferralPartnerPayoutBundle'
    ]);

    reconServiceSpy.getPayoutBundles.and.returnValue(of([]));
    reconServiceSpy.getAmbassadorPayoutBundle.and.returnValue(of(makeBundle([])));
    reconServiceSpy.getReferralPartnerPayoutBundle.and.returnValue(of(makeBundle([], { type: 'REFERRAL_PARTNER' })));

    await TestBed.configureTestingModule({
      declarations: [ReconDashboardComponent],
      imports: [RouterTestingModule],
      providers: [{ provide: ReconPayoutService, useValue: reconServiceSpy }]
    }).compileComponents();

    fixture = TestBed.createComponent(ReconDashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  describe('isZeroAmount()', () => {
    it('returns true when both total and commissionAmount are 0', () => {
      expect(component.isZeroAmount(makeReconPayout({ total: 0, commissionAmount: 0 }))).toBeTrue();
    });

    it('returns true when total is 0 and commissionAmount is undefined', () => {
      expect(component.isZeroAmount(makeReconPayout({ total: 0, commissionAmount: undefined }))).toBeTrue();
    });

    it('returns false when total is non-zero', () => {
      expect(component.isZeroAmount(makeReconPayout({ total: 50 }))).toBeFalse();
    });

    it('returns false when commissionAmount is non-zero (even if total is 0)', () => {
      expect(component.isZeroAmount(makeReconPayout({ total: 0, commissionAmount: 25 }))).toBeFalse();
    });
  });

  describe('isMissingName()', () => {
    it('returns true when toName is empty string', () => {
      expect(component.isMissingName(makeReconPayout({ toName: '' }))).toBeTrue();
    });

    it('returns true when toName is "Customer" (case-insensitive)', () => {
      expect(component.isMissingName(makeReconPayout({ toName: 'Customer' }))).toBeTrue();
      expect(component.isMissingName(makeReconPayout({ toName: 'CUSTOMER' }))).toBeTrue();
    });

    it('returns false for a real name', () => {
      expect(component.isMissingName(makeReconPayout({ toName: 'Thabo Nkosi' }))).toBeFalse();
    });
  });

  describe('isEwallet()', () => {
    it('returns true for a valid 06x number', () => {
      expect(component.isEwallet('0612345678')).toBeTrue();
    });

    it('returns true for a valid 07x number', () => {
      expect(component.isEwallet('0712345678')).toBeTrue();
    });

    it('returns true for a valid 08x number', () => {
      expect(component.isEwallet('0812345678')).toBeTrue();
    });

    it('returns true for a +27 international format', () => {
      expect(component.isEwallet('+27812345678')).toBeTrue();
    });

    it('returns false for a standard bank account number', () => {
      expect(component.isEwallet('62012345678')).toBeFalse();
    });

    it('returns false for an empty string', () => {
      expect(component.isEwallet('')).toBeFalse();
    });
  });

  describe('getStatusBadgeLabel()', () => {
    it('prefixes PENDING with dash', () => {
      expect(component.getStatusBadgeLabel('PENDING')).toBe('— PENDING');
    });

    it('prefixes PROCESSING with angle bracket', () => {
      expect(component.getStatusBadgeLabel('PROCESSING')).toBe('> PROCESSING');
    });

    it('prefixes COMPLETED with check mark', () => {
      expect(component.getStatusBadgeLabel('COMPLETED')).toBe('✓ COMPLETED');
    });

    it('prefixes VOIDED with cross', () => {
      expect(component.getStatusBadgeLabel('VOIDED')).toBe('✗ VOIDED');
    });

    it('returns unknown stage as-is', () => {
      expect(component.getStatusBadgeLabel('CUSTOM_STAGE')).toBe('CUSTOM_STAGE');
    });
  });

  describe('checkedCount() and actionableCount()', () => {
    it('checkedCount returns count of paid=true with non-zero amount', () => {
      const payouts = [
        makeReconPayout({ paid: true, total: 100 }),
        makeReconPayout({ id: 'p2', paid: true, total: 0, commissionAmount: 0 }),  // R0.00 — excluded
        makeReconPayout({ id: 'p3', paid: false, total: 50 })
      ];
      expect(component.checkedCount(payouts)).toBe(1);
    });

    it('actionableCount returns count of non-zero amount payouts', () => {
      const payouts = [
        makeReconPayout({ total: 100 }),
        makeReconPayout({ id: 'p2', total: 0, commissionAmount: 0 }),  // R0.00
        makeReconPayout({ id: 'p3', total: 50 })
      ];
      expect(component.actionableCount(payouts)).toBe(2);
    });

    it('actionableCount counts ambassador payout with non-zero commissionAmount', () => {
      const payouts = [
        makeReconPayout({ total: 0, commissionAmount: 75 })
      ];
      expect(component.actionableCount(payouts)).toBe(1);
    });
  });
});
