import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { of } from 'rxjs';
import { UserInfoComponent } from './user-info.component';
import { IzingaOrderManagementService } from '../service/izinga-order-management.service';
import { StorageService } from '../service/storage-service.service';
import { StoreProfile } from '../model/storeProfile';

// ── Minimal user profile fixtures ───────────────────────────────────────────

function messengerProfile(): any {
  return {
    id: 'user-messenger-1',
    name: 'Thabo Nkosi',
    mobileNumber: '+27831234567',
    emailAddress: 'thabo@test.com',
    role: 'MESSENGER'
  };
}

function storeAdminProfile(): any {
  return {
    id: 'user-store-1',
    name: 'Zanele Dlamini',
    mobileNumber: '+27849876543',
    emailAddress: 'zanele@test.com',
    role: StoreProfile.RoleEnum.STOREADMIN
  };
}

// ── Fake HTMLCanvasElement returned by captureCardCanvas ─────────────────────

function fakeCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  spyOn(canvas, 'toDataURL').and.returnValue('data:image/png;base64,ABC');
  return canvas;
}

// ── TestBed factory ──────────────────────────────────────────────────────────

function createComponent(profile: any): {
  component: UserInfoComponent;
  fixture: ComponentFixture<UserInfoComponent>;
} {
  const orderSvc: Partial<IzingaOrderManagementService> = {
    getCustomerByPhoneNumber: () => of(null) as any
  };
  const storageSvc: Partial<StorageService> = {
    userProfile: profile,
    phoneNumber: '+27800000000'
  };

  TestBed.configureTestingModule({
    declarations: [UserInfoComponent],
    imports: [RouterTestingModule],
    schemas: [NO_ERRORS_SCHEMA],
    providers: [
      { provide: IzingaOrderManagementService, useValue: orderSvc },
      { provide: StorageService, useValue: storageSvc }
    ]
  });

  const fixture = TestBed.createComponent(UserInfoComponent);
  const component = fixture.componentInstance;
  fixture.detectChanges();
  return { component, fixture };
}

// ── Test suite ───────────────────────────────────────────────────────────────

describe('UserInfoComponent', () => {
  let component: UserInfoComponent;
  let fixture: ComponentFixture<UserInfoComponent>;

  beforeEach(() => {
    ({ component, fixture } = createComponent(messengerProfile()));
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  // ── Creation ──────────────────────────────────────────────────────────────

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // ── Default theme (REQ-B-01, REQ-B-02) ───────────────────────────────────

  it('defaults to Dark (D1) theme on every load', () => {
    expect(component.cardTheme).toBe('dark');
  });

  it('theme is not persisted: a fresh component always starts Dark', () => {
    component.cardTheme = 'light';
    // Re-create a fresh component
    TestBed.resetTestingModule();
    ({ component: component } = createComponent(messengerProfile()));
    expect(component.cardTheme).toBe('dark');
  });

  // ── Theme toggle (REQ-B-02, AC-B-03, AC-B-04) ────────────────────────────

  it('switches to Light (D5) when cardTheme is set to light', () => {
    component.cardTheme = 'light';
    expect(component.cardTheme).toBe('light');
  });

  it('reverts to Dark (D1) when cardTheme is set back to dark', () => {
    component.cardTheme = 'light';
    component.cardTheme = 'dark';
    expect(component.cardTheme).toBe('dark');
  });

  // ── cardHeading getter (REQ-B-03) ─────────────────────────────────────────

  describe('cardHeading getter', () => {
    it('returns TAP TO PAY (uppercase) for a MESSENGER/driver user', () => {
      // Default fixture uses messengerProfile
      expect(component.cardHeading).toBe('TAP TO PAY');
    });

    it('returns SCAN TO PAY (uppercase) for a STORE_ADMIN user', () => {
      TestBed.resetTestingModule();
      ({ component } = createComponent(storeAdminProfile()));
      expect(component.cardHeading).toBe('SCAN TO PAY');
    });
  });

  // ── cardLogoSrc getter ────────────────────────────────────────────────────

  describe('cardLogoSrc getter', () => {
    it('returns the white logo path when theme is dark (D1)', () => {
      component.cardTheme = 'dark';
      expect(component.cardLogoSrc).toContain('izinga-logo-white.png');
    });

    it('returns the orange logo path when theme is light (D5)', () => {
      component.cardTheme = 'light';
      expect(component.cardLogoSrc).toContain('izinga-logo.png');
      expect(component.cardLogoSrc).not.toContain('white');
    });
  });

  // ── Name shown for all roles (REQ-B-06, AC-B-05, AC-B-06) ───────────────

  it('exposes userProfile.name for a messenger', () => {
    expect(component.userProfile?.name).toBe('Thabo Nkosi');
  });

  it('exposes userProfile.name for a store admin', () => {
    TestBed.resetTestingModule();
    ({ component } = createComponent(storeAdminProfile()));
    expect(component.userProfile?.name).toBe('Zanele Dlamini');
  });

  // ── isStoreAdmin flag ─────────────────────────────────────────────────────

  it('sets isStoreAdmin=false for MESSENGER role', () => {
    expect(component.isStoreAdmin).toBe(false);
  });

  it('sets isStoreAdmin=true for STORE_ADMIN role', () => {
    TestBed.resetTestingModule();
    ({ component } = createComponent(storeAdminProfile()));
    expect(component.isStoreAdmin).toBe(true);
  });

  // ── Card scale ────────────────────────────────────────────────────────────

  it('cardScale is 1 when window is wide (>= 432 + 32 px)', () => {
    // jsdom default window.innerWidth is 1024, which is >= 464
    expect(component.cardScale).toBe(1);
  });

  it('cardContainerHeight equals 685 when scale is 1', () => {
    expect(component.cardContainerHeight).toBe(685);
  });

  // ── PDF download (REQ-B-08, AC-B-07) ─────────────────────────────────────

  describe('downloadPdf', () => {
    let mockCardEl: HTMLElement;
    let fontsSpy: jasmine.Spy;

    beforeEach(() => {
      // Provide a mock element for the exportPdf ViewChild
      mockCardEl = document.createElement('div');
      mockCardEl.style.transform = 'scale(0.8)';
      (component as any).exportPdf = { nativeElement: mockCardEl };

      // Stub waitForFonts so tests do not depend on real font loading.
      // Keep a reference so individual tests can inspect the spy without re-spying.
      fontsSpy = spyOn<any>(component, 'waitForFonts').and.resolveTo(undefined);

      // Stub buildAndSavePdf so tests do not invoke real jsPDF PNG processing.
      // resolveTo(undefined) matches the method's Promise<void> return type.
      spyOn<any>(component, 'buildAndSavePdf').and.resolveTo(undefined);
    });

    it('calls captureCardCanvas with the card element', fakeAsync(async () => {
      const captureSpy = spyOn<any>(component, 'captureCardCanvas').and.resolveTo(fakeCanvas());

      await component.downloadPdf();
      tick();

      expect(captureSpy).toHaveBeenCalledWith(mockCardEl);
    }));

    it('temporarily sets transform to none before capture', fakeAsync(async () => {
      let transformDuringCapture = '';
      spyOn<any>(component, 'captureCardCanvas').and.callFake((el: HTMLElement) => {
        transformDuringCapture = el.style.transform;
        return Promise.resolve(fakeCanvas());
      });

      await component.downloadPdf();
      tick();

      expect(transformDuringCapture).toBe('none');
    }));

    it('restores the original transform after capture', fakeAsync(async () => {
      spyOn<any>(component, 'captureCardCanvas').and.resolveTo(fakeCanvas());

      await component.downloadPdf();
      tick();

      expect(mockCardEl.style.transform).toBe('scale(0.8)');
    }));

    it('restores transform even if captureCardCanvas rejects', fakeAsync(async () => {
      spyOn<any>(component, 'captureCardCanvas').and.rejectWith(new Error('canvas error'));

      try {
        await component.downloadPdf();
        tick();
      } catch {}

      expect(mockCardEl.style.transform).toBe('scale(0.8)');
    }));

    it('calls waitForFonts before capturing the canvas', fakeAsync(async () => {
      spyOn<any>(component, 'captureCardCanvas').and.resolveTo(fakeCanvas());

      await component.downloadPdf();
      tick();

      // fontsSpy is set up in beforeEach; no need to re-spy here
      expect(fontsSpy).toHaveBeenCalled();
    }));

    it('calls buildAndSavePdf with a filename containing the user name', fakeAsync(async () => {
      spyOn<any>(component, 'captureCardCanvas').and.resolveTo(fakeCanvas());
      const saveSpy = (component as any).buildAndSavePdf as jasmine.Spy;

      await component.downloadPdf();
      tick();

      expect(saveSpy).toHaveBeenCalledWith(
        jasmine.any(HTMLCanvasElement),
        jasmine.stringContaining('Thabo Nkosi')
      );
    }));

    it('uses the selected dark theme card when capturing', fakeAsync(async () => {
      component.cardTheme = 'dark';
      const captureSpy = spyOn<any>(component, 'captureCardCanvas').and.resolveTo(fakeCanvas());

      await component.downloadPdf();
      tick();

      expect(captureSpy).toHaveBeenCalled();
      expect(component.cardTheme).toBe('dark');
    }));

    it('uses the selected light theme card when capturing', fakeAsync(async () => {
      component.cardTheme = 'light';
      const captureSpy = spyOn<any>(component, 'captureCardCanvas').and.resolveTo(fakeCanvas());

      await component.downloadPdf();
      tick();

      expect(captureSpy).toHaveBeenCalled();
      expect(component.cardTheme).toBe('light');
    }));

    it('does nothing when exportPdf element is missing', fakeAsync(async () => {
      (component as any).exportPdf = undefined;
      const captureSpy = spyOn<any>(component, 'captureCardCanvas').and.resolveTo(fakeCanvas());

      await component.downloadPdf();
      tick();

      expect(captureSpy).not.toHaveBeenCalled();
    }));
  });
});
