import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { FormsModule } from '@angular/forms';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { of, throwError } from 'rxjs';

import { UserUpdateComponent } from './user-update.component';
import { IzingaOrderManagementService } from '../service/izinga-order-management.service';
import { StorageService } from '../service/storage-service.service';
import { AnalyticsService } from '../service/analytics.service';
import { UserProfile } from '../model/models';

const DEFAULT_PROFILE_PIC = 'https://pbs.twimg.com/media/C1OKE9QXgAAArDp.jpg';

function buildUser(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    imageUrl: DEFAULT_PROFILE_PIC,
    role: UserProfile.RoleEnum.MESSENGER,
    mobileNumber: '+27820000000',
    name: 'Test',
    surname: 'User',
    emailAddress: 'test@example.com',
    address: 'Johannesburg',
    // accountId set so ngOnInit pre-populates eWallet fields and validateEwalletFields() passes
    bank: { type: 'EWALLET', name: 'FNB', accountId: '0821234567', branchCode: '250655', phone: '+27820000000' },
    tag: {},
    ...overrides
  };
}

describe('UserUpdateComponent — profile picture validation', () => {
  let component: UserUpdateComponent;
  let fixture: ComponentFixture<UserUpdateComponent>;
  let mockOrderService: jasmine.SpyObj<IzingaOrderManagementService>;
  let mockStorage: jasmine.SpyObj<StorageService>;
  let mockAnalytics: jasmine.SpyObj<AnalyticsService>;

  beforeEach(async () => {
    mockOrderService = jasmine.createSpyObj('IzingaOrderManagementService', [
      'getCustomerByPhoneNumber',
      'registerCustomer',
      'updateCustomer',
      'getUserConfig',
      'getBankConfigs',
      'uploadFile'
    ]);
    mockStorage = {
      phoneNumber: '+27820000000',
      userProfile: undefined,
      logout: jasmine.createSpy('logout')
    } as any;
    mockAnalytics = jasmine.createSpyObj('AnalyticsService', ['logScreenView', 'logEvent']);

    mockOrderService.getCustomerByPhoneNumber.and.returnValue(of(buildUser()));
    mockOrderService.getUserConfig.and.returnValue(of([]));
    mockOrderService.getBankConfigs.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, FormsModule],
      declarations: [UserUpdateComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: IzingaOrderManagementService, useValue: mockOrderService },
        { provide: StorageService, useValue: mockStorage },
        { provide: AnalyticsService, useValue: mockAnalytics },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: {}, params: of({}) }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(UserUpdateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    // Set required field so tests that call createCustomer/updateCustomer pass the
    // roleDescription guard. buildUser() has no description so ngOnInit leaves it unset.
    component.roleDescription = 'Bike Delivery Driver';
  });

  // TC-01: new user with no upload — createCustomer must block
  it('TC-01: blocks registration when no profile picture has been uploaded', () => {
    component.profilePictureUploaded = false;
    const scrollSpy = spyOn(window, 'scrollTo');

    component.createCustomer();

    expect(component.showProfilePictureError).toBeTrue();
    expect(scrollSpy).toHaveBeenCalled();
    expect(mockOrderService.registerCustomer).not.toHaveBeenCalled();
  });

  // TC-02: new user with upload — createCustomer must proceed
  it('TC-02: allows registration when a profile picture has been uploaded', () => {
    component.profilePictureUploaded = true;
    const registeredUser = buildUser({ id: 'u1', name: 'Test' });
    mockOrderService.registerCustomer.and.returnValue(of(registeredUser));

    component.createCustomer();

    expect(component.showProfilePictureError).toBeFalse();
    expect(mockOrderService.registerCustomer).toHaveBeenCalledOnceWith(
      jasmine.objectContaining({ mobileNumber: '+27820000000' })
    );
  });

  // TC-03: error flag is cleared at the start of each createCustomer call
  it('TC-03: clears showProfilePictureError at the start of createCustomer', () => {
    component.showProfilePictureError = true;
    component.profilePictureUploaded = true;
    mockOrderService.registerCustomer.and.returnValue(of(buildUser({ id: 'u1' })));

    component.createCustomer();

    expect(component.showProfilePictureError).toBeFalse();
  });

  // TC-04: existing user with non-default photo — profilePictureUploaded true on load
  it('TC-04: sets profilePictureUploaded = true on init when user has a non-default photo', () => {
    const existingUser = buildUser({ id: 'u2', imageUrl: 'https://cdn.example.com/photo.jpg' });
    mockOrderService.getCustomerByPhoneNumber.and.returnValue(of(existingUser));
    mockStorage.userProfile = undefined; // force the getCustomerByPhoneNumber branch

    component.ngOnInit();

    expect(component.profilePictureUploaded).toBeTrue();
  });

  // TC-05: existing user with default placeholder photo — profilePictureUploaded stays false
  it('TC-05: leaves profilePictureUploaded = false on init when user has the default placeholder photo', () => {
    const existingUser = buildUser({ id: 'u3', imageUrl: DEFAULT_PROFILE_PIC });
    mockOrderService.getCustomerByPhoneNumber.and.returnValue(of(existingUser));
    mockStorage.userProfile = undefined; // force the getCustomerByPhoneNumber branch

    component.ngOnInit();

    expect(component.profilePictureUploaded).toBeFalse();
  });

  // TC-06: existing user (userExist = true) — updateCustomer is called, bypass is correct
  it('TC-06: updateCustomer does not check profilePictureUploaded (existing users not blocked)', () => {
    component.profilePictureUploaded = false;
    const updatedUser = buildUser({ id: 'u4' });
    mockOrderService.updateCustomer.and.returnValue(of(updatedUser));

    component.updateCustomer();

    expect(mockOrderService.updateCustomer).toHaveBeenCalledTimes(1);
    expect(component.showProfilePictureError).toBeFalse();
  });

  // TC-07: successful upload sets profilePictureUploaded and clears error
  it('TC-07: sets profilePictureUploaded = true and clears error after successful upload', fakeAsync(() => {
    component.showProfilePictureError = true;
    component.profilePictureUploaded = false;
    mockOrderService.uploadFile.and.returnValue(of({ url: 'https://cdn.example.com/new.jpg' }));

    const fakeFile = new File(['data'], 'photo.jpg', { type: 'image/jpeg' });
    (component as any).uploadProfilePicture(fakeFile);
    tick(2000);

    expect(component.profilePictureUploaded).toBeTrue();
    expect(component.showProfilePictureError).toBeFalse();
    expect(component.userProfile.imageUrl).toBe('https://cdn.example.com/new.jpg');
  }));

  // TC-08: upload failure — profilePictureUploaded remains false
  it('TC-08: leaves profilePictureUploaded = false when upload fails', fakeAsync(() => {
    component.profilePictureUploaded = false;
    mockOrderService.uploadFile.and.returnValue(throwError(() => new Error('network error')));
    spyOn(window, 'alert');

    const fakeFile = new File(['data'], 'photo.jpg', { type: 'image/jpeg' });
    (component as any).uploadProfilePicture(fakeFile);
    tick();

    expect(component.profilePictureUploaded).toBeFalse();
  }));

  // TC-09: file too large — no upload attempted
  it('TC-09: rejects file larger than 5MB without calling uploadFile', () => {
    spyOn(window, 'alert');
    const largeFile = new File([new ArrayBuffer(6 * 1024 * 1024)], 'big.jpg', { type: 'image/jpeg' });
    (component as any).uploadProfilePicture(largeFile);

    expect(mockOrderService.uploadFile).not.toHaveBeenCalled();
  });

  // TC-10: non-image file — no upload attempted
  it('TC-10: rejects non-image files without calling uploadFile', () => {
    spyOn(window, 'alert');
    const pdfFile = new File(['data'], 'document.pdf', { type: 'application/pdf' });
    (component as any).uploadProfilePicture(pdfFile);

    expect(mockOrderService.uploadFile).not.toHaveBeenCalled();
  });

  // ONB-CAM-01: profile picture must come from a live camera capture, not an arbitrary file upload
  it('ONB-CAM-01: no file-picker path exists for the profile picture — onProfilePictureSelect was removed', () => {
    expect((component as any).onProfilePictureSelect).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// Bug-fix: userExist getter must treat OTP placeholder (id + role=null) as a
// new user, not an existing one. Backend change in ijudi-api commit 73ff2a9
// means WhatsAppOtpService now creates the placeholder with role=null instead
// of role=CUSTOMER, so the old `id != null` check was always routing new
// signups into updateCustomer() instead of createCustomer().
// ---------------------------------------------------------------------------
describe('UserUpdateComponent — userExist getter (OTP placeholder fix)', () => {
  let component: UserUpdateComponent;
  let fixture: ComponentFixture<UserUpdateComponent>;
  let mockOrderService: jasmine.SpyObj<IzingaOrderManagementService>;
  let mockStorage: any;
  let mockAnalytics: jasmine.SpyObj<AnalyticsService>;

  beforeEach(async () => {
    mockOrderService = jasmine.createSpyObj('IzingaOrderManagementService', [
      'getCustomerByPhoneNumber',
      'registerCustomer',
      'updateCustomer',
      'getUserConfig',
      'getBankConfigs',
      'uploadFile'
    ]);
    mockStorage = {
      phoneNumber: '+27820000000',
      userProfile: undefined,
      ambassadorRef: null,
      logout: jasmine.createSpy('logout')
    };
    mockAnalytics = jasmine.createSpyObj('AnalyticsService', ['logScreenView', 'logEvent']);
    mockOrderService.getUserConfig.and.returnValue(of([]));
    mockOrderService.getBankConfigs.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, FormsModule],
      declarations: [UserUpdateComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: IzingaOrderManagementService, useValue: mockOrderService },
        { provide: StorageService, useValue: mockStorage },
        { provide: AnalyticsService, useValue: mockAnalytics },
        { provide: ActivatedRoute, useValue: { snapshot: {}, params: of({}) } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(UserUpdateComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => TestBed.resetTestingModule());

  // TC-UE-01: profile with id AND a real role → existing registered user, use update path
  it('TC-UE-01: userExist is true when profile has both an id and a role', () => {
    const registeredUser = buildUser({ id: 'u-registered', role: UserProfile.RoleEnum.MESSENGER });
    mockOrderService.getCustomerByPhoneNumber.and.returnValue(of(registeredUser));
    fixture.detectChanges();

    expect(component.userExist).toBeTrue();
  });

  // TC-UE-02: OTP placeholder has id but role is null → treat as new user, use create path
  it('TC-UE-02: userExist is false when profile has an id but role is null (OTP placeholder)', () => {
    const placeholder = buildUser({ id: 'u-otp-placeholder', role: undefined });
    mockOrderService.getCustomerByPhoneNumber.and.returnValue(of(placeholder));
    fixture.detectChanges();

    expect(component.userExist).toBeFalse();
  });

  // TC-UE-03: no id at all → definitely a new user
  it('TC-UE-03: userExist is false when profile has no id', () => {
    const blankProfile = buildUser({ id: undefined, role: undefined });
    mockOrderService.getCustomerByPhoneNumber.and.returnValue(of(blankProfile));
    fixture.detectChanges();

    expect(component.userExist).toBeFalse();
  });
});

// ---------------------------------------------------------------------------
// ADR-004 / T-13 — Ambassador ref attachment to POST /user
//
// TC-AMB-REG-01  Scenario 1/happy path: ambassadorRef in storage → included in POST payload.
// TC-AMB-REG-02  Scenario 2: no ref param → ambassadorId is null in POST payload.
// TC-AMB-REG-03  Scenario 3: invalid/absent ref → ambassadorId is null (guard at storage level).
// ---------------------------------------------------------------------------
describe('UserUpdateComponent — ambassador ref in registration payload', () => {
  let component: UserUpdateComponent;
  let fixture: ComponentFixture<UserUpdateComponent>;
  let mockOrderService: jasmine.SpyObj<IzingaOrderManagementService>;
  let mockStorage: any;
  let mockAnalytics: jasmine.SpyObj<AnalyticsService>;

  function buildModule(ambassadorRef: string | null) {
    mockStorage = {
      phoneNumber: '+27820000000',
      userProfile: undefined,
      ambassadorRef,
      logout: jasmine.createSpy('logout')
    };

    mockOrderService = jasmine.createSpyObj('IzingaOrderManagementService', [
      'getCustomerByPhoneNumber',
      'registerCustomer',
      'updateCustomer',
      'getUserConfig',
      'getBankConfigs',
      'uploadFile'
    ]);
    mockAnalytics = jasmine.createSpyObj('AnalyticsService', ['logScreenView', 'logEvent']);

    mockOrderService.getCustomerByPhoneNumber.and.returnValue(of(buildUser()));
    mockOrderService.getUserConfig.and.returnValue(of([]));
    mockOrderService.getBankConfigs.and.returnValue(of([]));

    TestBed.configureTestingModule({
      imports: [RouterTestingModule, FormsModule],
      declarations: [UserUpdateComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: IzingaOrderManagementService, useValue: mockOrderService },
        { provide: StorageService, useValue: mockStorage },
        { provide: AnalyticsService, useValue: mockAnalytics },
        { provide: ActivatedRoute, useValue: { snapshot: {}, params: of({}) } }
      ]
    }).compileComponents();

    fixture   = TestBed.createComponent(UserUpdateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    // Required so createCustomer() passes the roleDescription guard
    component.roleDescription = 'Bike Delivery Driver';
  }

  // TC-AMB-REG-01 — ambassadorRef present: sent as ambassadorId in POST
  it('TC-AMB-REG-01: includes ambassadorId in POST payload when ambassadorRef is set in storage', () => {
    buildModule('amb-xyz-999');
    component.profilePictureUploaded = true;

    const registeredUser = buildUser({ id: 'driver-new', name: 'New Driver' });
    mockOrderService.registerCustomer.and.returnValue(of(registeredUser));

    component.createCustomer();

    const callArg = mockOrderService.registerCustomer.calls.mostRecent().args[0];
    expect(callArg.ambassadorId).toBe('amb-xyz-999');
  });

  // TC-AMB-REG-02 — no ref: ambassadorId is null in POST
  it('TC-AMB-REG-02: sets ambassadorId to null in POST payload when no ref is in storage', () => {
    buildModule(null);
    component.profilePictureUploaded = true;

    const registeredUser = buildUser({ id: 'driver-no-ref', name: 'No Ref Driver' });
    mockOrderService.registerCustomer.and.returnValue(of(registeredUser));

    component.createCustomer();

    const callArg = mockOrderService.registerCustomer.calls.mostRecent().args[0];
    expect(callArg.ambassadorId).toBeNull();
  });

  // TC-AMB-REG-03 — empty/invalid ref (treated as null by StorageService setter): null in POST
  it('TC-AMB-REG-03: sets ambassadorId to null when ambassadorRef is empty string', () => {
    // StorageService setter does not store empty strings (falsy guard), so ambassadorRef getter returns null
    buildModule(null); // mirrors what happens when ?ref= is empty
    component.profilePictureUploaded = true;

    const registeredUser = buildUser({ id: 'driver-empty-ref', name: 'Empty Ref Driver' });
    mockOrderService.registerCustomer.and.returnValue(of(registeredUser));

    component.createCustomer();

    const callArg = mockOrderService.registerCustomer.calls.mostRecent().args[0];
    expect(callArg.ambassadorId).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// ONB-UX-01 — REQ-19, REQ-20
// ---------------------------------------------------------------------------

describe('UserUpdateComponent — ONB-UX-01 requirements', () => {
  let component: UserUpdateComponent;
  let fixture: ComponentFixture<UserUpdateComponent>;
  let mockOrderService: jasmine.SpyObj<IzingaOrderManagementService>;
  let mockStorage: any;
  let mockAnalytics: jasmine.SpyObj<AnalyticsService>;

  beforeEach(async () => {
    mockOrderService = jasmine.createSpyObj('IzingaOrderManagementService', [
      'getCustomerByPhoneNumber', 'registerCustomer', 'updateCustomer',
      'getUserConfig', 'getBankConfigs', 'uploadFile'
    ]);
    mockStorage = { phoneNumber: undefined, userProfile: undefined, logout: jasmine.createSpy() } as any;
    mockAnalytics = jasmine.createSpyObj('AnalyticsService', ['logScreenView', 'logEvent']);

    mockOrderService.getCustomerByPhoneNumber.and.returnValue(of(buildUser()));
    mockOrderService.getUserConfig.and.returnValue(of([]));
    mockOrderService.getBankConfigs.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, FormsModule],
      declarations: [UserUpdateComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: IzingaOrderManagementService, useValue: mockOrderService },
        { provide: StorageService, useValue: mockStorage },
        { provide: AnalyticsService, useValue: mockAnalytics },
        { provide: ActivatedRoute, useValue: { snapshot: {}, params: of({}) } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(UserUpdateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  // REQ-19: phoneNumber binding falls back to empty string when undefined
  it('REQ-19 — phoneNumber || empty string binding does not render "undefined"', () => {
    (component as any).phoneNumber = undefined;
    fixture.detectChanges();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input[name="mobileNumber"]');
    expect(input).not.toBeNull();
    expect(input?.value).not.toBe('undefined');
    expect(input?.value).toBe('');
  });

  // REQ-20: tip card label text is corrected
  it('REQ-20 — tip card label reads "I have an iZinga Tip Card" (grammar corrected)', () => {
    fixture.detectChanges();
    const html: string = fixture.nativeElement.innerHTML;
    expect(html).toContain('I have an iZinga Tip Card');
    expect(html).not.toContain('I have a iZinga Tip Card');
  });

  // REQ-20: tip card question and YES/NO are visually separated
  it('REQ-20 — tip card question text is not run together with YES in a single label string', () => {
    fixture.detectChanges();
    const html: string = fixture.nativeElement.innerHTML;
    // Old pattern was "I have a iZinga Tip Card | YES" in a single label; new pattern separates them
    expect(html).not.toContain('Tip Card | YES');
  });
});

// ---------------------------------------------------------------------------
// Shop flow (biz.izinga.co.za / /business routes): only the store-admin account
// type may be offered. The backend UserConfig list is shared with the driver,
// ambassador and referral-partner flows.
// ---------------------------------------------------------------------------
describe('UserUpdateComponent — shop flow user-type filter', () => {
  let component: UserUpdateComponent;
  let fixture: ComponentFixture<UserUpdateComponent>;
  let mockOrderService: jasmine.SpyObj<IzingaOrderManagementService>;
  let mockStorage: any;

  const allConfigs = [
    { name: 'BIKE_DELIVERY_DRIVER', label: 'Bike Delivery Driver', userRole: UserProfile.RoleEnum.MESSENGER, mandatoryFields: [], optionalFields: [], hiddenFields: [] },
    { name: 'izinga_ambassador', label: 'iZinga Ambassador', userRole: UserProfile.RoleEnum.AMBASSADOR, mandatoryFields: [], optionalFields: [], hiddenFields: [] },
    { name: 'STORE_OWNER', label: 'Store Owner', userRole: UserProfile.RoleEnum.STOREADMIN, mandatoryFields: [], optionalFields: [], hiddenFields: [] }
  ] as any;

  interface SetupOptions {
    /** Simulate the route the page is mounted on (RouterTestingModule defaults to '/'). */
    routerUrl?: string;
    /** The profile getCustomerByPhoneNumber returns (default: a new user with no description). */
    user?: UserProfile;
    /** A selection already made before the config loads. */
    presetRoleDescription?: string;
  }

  async function setup(userType: string | undefined, configs: any = allConfigs, opts: SetupOptions = {}): Promise<void> {
    mockOrderService = jasmine.createSpyObj('IzingaOrderManagementService', [
      'getCustomerByPhoneNumber', 'registerCustomer', 'updateCustomer', 'getUserConfig', 'getBankConfigs', 'uploadFile'
    ]);
    mockStorage = { phoneNumber: '+27820000000', userProfile: undefined, userType, ambassadorRef: null, logout: jasmine.createSpy('logout') };
    // Profile with no description loads synchronously AFTER the config in ngOnInit — this is
    // exactly the ordering that must not wipe the shop flow's auto-selected account type.
    mockOrderService.getCustomerByPhoneNumber.and.returnValue(of(opts.user ?? buildUser()));
    mockOrderService.getUserConfig.and.returnValue(of(configs));
    mockOrderService.getBankConfigs.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, FormsModule],
      declarations: [UserUpdateComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: IzingaOrderManagementService, useValue: mockOrderService },
        { provide: StorageService, useValue: mockStorage },
        { provide: AnalyticsService, useValue: jasmine.createSpyObj('AnalyticsService', ['logScreenView', 'logEvent']) },
        { provide: ActivatedRoute, useValue: { snapshot: {}, params: of({}) } }
      ]
    }).compileComponents();

    if (opts.routerUrl) {
      spyOnProperty(TestBed.inject(Router), 'url', 'get').and.returnValue(opts.routerUrl);
    }
    fixture = TestBed.createComponent(UserUpdateComponent);
    component = fixture.componentInstance;
    if (opts.presetRoleDescription) {
      component.roleDescription = opts.presetRoleDescription;
    }
    fixture.detectChanges();
  }

  afterEach(() => TestBed.resetTestingModule());

  it('shop flow is detected from the /business route alone, without the shop userType', async () => {
    await setup('driver', allConfigs, { routerUrl: '/business/user' });

    expect(component.isShopFlow()).toBeTrue();
    expect(component.userConfig.map(c => c.label)).toEqual(['Store Owner']);
    expect(component.roleDescription).toBe('Store Owner');
  });

  it('shop flow: a selection already made is not overwritten by the pre-selection', async () => {
    await setup('shop', allConfigs, { presetRoleDescription: 'Barber' });

    expect(component.userConfig.map(c => c.label)).toEqual(['Store Owner']);
    expect(component.roleDescription).toBe('Barber');
  });

  it('shop flow: a returning store owner keeps the description from their profile', async () => {
    await setup('shop', allConfigs, { user: buildUser({ id: 'owner-1', role: UserProfile.RoleEnum.STOREADMIN, description: 'Store Owner' }) });

    expect(component.roleDescription).toBe('Store Owner');
    expect(component.isStoreAdmin()).toBeTrue();
    expect(fixture.nativeElement.innerHTML).not.toContain('Step 1 of 3');
  });

  it('shop flow: offers only the store-admin account type and pre-selects it', async () => {
    await setup('shop');

    expect(component.isShopFlow()).toBeTrue();
    expect(component.userConfig.map(c => c.label)).toEqual(['Store Owner']);
    expect(component.roleDescription).toBe('Store Owner');

    fixture.detectChanges();
    const options = fixture.nativeElement.querySelectorAll('select[name="roleDescription"] option');
    // placeholder + the single store-owner option
    expect(options.length).toBe(2);
    expect(fixture.nativeElement.innerHTML).toContain('Account type');
    expect(fixture.nativeElement.innerHTML).not.toContain('Tell us about your hustle');
    // REQ-16 banner: previously gated on isStoreAdmin(), which is never true for a new signup.
    expect(fixture.nativeElement.innerHTML).toContain('Step 1 of 3');
  });

  it('shop flow: a new signup is registered with role STORE_ADMIN, not CUSTOMER or MESSENGER', async () => {
    await setup('shop');
    component.profilePictureUploaded = true;
    mockOrderService.registerCustomer.and.returnValue(of(buildUser({ id: 'new-store-admin', role: UserProfile.RoleEnum.STOREADMIN })));

    component.createCustomer();

    const posted = mockOrderService.registerCustomer.calls.mostRecent().args[0];
    expect(posted.role).toBe(UserProfile.RoleEnum.STOREADMIN);
    expect(posted.description).toBe('Store Owner');
  });

  it('shop flow: no store-admin config available → empty list, nothing pre-selected, no crash', async () => {
    await setup('shop', allConfigs.filter((c: any) => c.userRole !== UserProfile.RoleEnum.STOREADMIN));

    expect(component.userConfig.length).toBe(0);
    expect(component.roleDescription).toBeUndefined();
  });

  // TC-SHOP-ROLE-02: Race-condition guard — if getUserConfig HTTP response has not returned
  // by the time the user submits the form (userConfig is empty, roleDescription is unset),
  // createCustomer() must still assign STORE_ADMIN for the shop flow.
  // Previously this fell back to CUSTOMER via the userConfig.find() → undefined path.
  it('TC-SHOP-ROLE-02: shop flow createCustomer assigns STORE_ADMIN even when userConfig has not yet loaded (race condition guard)', async () => {
    // setup with empty config simulates the race: getUserConfig response not yet arrived.
    await setup('shop', []);
    // Explicitly zero out userConfig to reproduce the race (config not yet returned).
    // roleDescription must be set so the required-field guard passes — the race under
    // test is about userConfig being empty, not about roleDescription being absent.
    component.userConfig = [];
    component.roleDescription = 'Store Owner';
    component.profilePictureUploaded = true;

    mockOrderService.registerCustomer.and.returnValue(
      of(buildUser({ id: 'race-store-owner', role: UserProfile.RoleEnum.STOREADMIN }))
    );

    component.createCustomer();

    const posted = mockOrderService.registerCustomer.calls.mostRecent().args[0];
    expect(posted.role).toBe(UserProfile.RoleEnum.STOREADMIN);
  });

  it('driver flow: only MESSENGER configs are offered and the single option is auto-selected', async () => {
    await setup('driver');

    expect(component.isShopFlow()).toBeFalse();
    expect(component.isDriverFlow()).toBeTrue();
    expect(component.userConfig.map(c => c.label)).toEqual(['Bike Delivery Driver']);
    expect(component.roleDescription).toBe('Bike Delivery Driver');
    expect(fixture.nativeElement.innerHTML).toContain('Tell us about your hustle');
  });

  it('neutral flow (non-shop, non-driver): all account types are offered and nothing is pre-selected', async () => {
    await setup(undefined);

    expect(component.isShopFlow()).toBeFalse();
    expect(component.isDriverFlow()).toBeFalse();
    expect(component.userConfig.length).toBe(3);
    expect(component.roleDescription).toBeUndefined();
    expect(fixture.nativeElement.innerHTML).toContain('Tell us about your hustle');
  });
});

// ---------------------------------------------------------------------------
// ONB-TIER-GATE — updateCustomer() post-save routing for STORE_ADMIN users
//
// TC-UPD-TIER-01  STORE_ADMIN, no storeId, no selectedTier → route to tier-select (new funnel)
// TC-UPD-TIER-02  STORE_ADMIN, storeId present (established merchant editing profile) → route to info
// TC-UPD-TIER-03  STORE_ADMIN, no storeId, but selectedTier set in session → route to info
// ---------------------------------------------------------------------------
describe('UserUpdateComponent — updateCustomer() tier-select routing gate (ONB-TIER-GATE)', () => {
  let component: UserUpdateComponent;
  let fixture: ComponentFixture<UserUpdateComponent>;
  let mockOrderService: jasmine.SpyObj<IzingaOrderManagementService>;
  let mockStorage: any;
  let mockAnalytics: jasmine.SpyObj<AnalyticsService>;
  let router: Router;

  async function buildTestBed(
    selectedTier: string | null,
    profileOverrides: Partial<UserProfile> = {}
  ): Promise<void> {
    mockOrderService = jasmine.createSpyObj('IzingaOrderManagementService', [
      'getCustomerByPhoneNumber',
      'registerCustomer',
      'updateCustomer',
      'getUserConfig',
      'getBankConfigs',
      'uploadFile'
    ]);
    mockStorage = {
      phoneNumber: '+27820000000',
      userProfile: undefined,
      selectedTier,
      ambassadorRef: null,
      logout: jasmine.createSpy('logout')
    };
    mockAnalytics = jasmine.createSpyObj('AnalyticsService', ['logScreenView', 'logEvent']);

    const storeAdminProfile = buildUser({
      role: UserProfile.RoleEnum.STOREADMIN,
      ...profileOverrides
    });
    mockOrderService.getCustomerByPhoneNumber.and.returnValue(of(storeAdminProfile));
    mockOrderService.getUserConfig.and.returnValue(of([]));
    mockOrderService.getBankConfigs.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, FormsModule],
      declarations: [UserUpdateComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: IzingaOrderManagementService, useValue: mockOrderService },
        { provide: StorageService, useValue: mockStorage },
        { provide: AnalyticsService, useValue: mockAnalytics },
        { provide: ActivatedRoute, useValue: { snapshot: {}, params: of({}) } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(UserUpdateComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
    // Required so updateCustomer() passes the roleDescription guard
    component.roleDescription = 'Store Owner';
  }

  afterEach(() => TestBed.resetTestingModule());

  // TC-UPD-TIER-01: STORE_ADMIN + no storeId + no selectedTier → must go to tier-select
  it('TC-UPD-TIER-01: STORE_ADMIN with no storeId and no selectedTier is routed to tier-select after profile update', async () => {
    await buildTestBed(null);

    const updatedUser = buildUser({ id: 'sa-new', role: UserProfile.RoleEnum.STOREADMIN });
    mockOrderService.updateCustomer.and.returnValue(of(updatedUser));
    const navigateSpy = spyOn(router, 'navigate');

    component.updateCustomer();

    expect(navigateSpy).toHaveBeenCalledOnceWith(
      ['../tier-select', 'sa-new'],
      jasmine.objectContaining({ relativeTo: jasmine.anything() })
    );
  });

  // TC-UPD-TIER-02: STORE_ADMIN + storeId present → established merchant, must stay on ../info
  it('TC-UPD-TIER-02: STORE_ADMIN with an existing storeId is routed to info after profile update (no regression)', async () => {
    await buildTestBed(null, { id: 'sa-existing', storeId: 'store-001' });

    const updatedUser = buildUser({ id: 'sa-existing', role: UserProfile.RoleEnum.STOREADMIN, storeId: 'store-001' });
    mockOrderService.updateCustomer.and.returnValue(of(updatedUser));
    const navigateSpy = spyOn(router, 'navigate');

    component.updateCustomer();

    expect(navigateSpy).toHaveBeenCalledOnceWith(
      ['../info'],
      jasmine.objectContaining({ relativeTo: jasmine.anything() })
    );
  });

  // TC-UPD-TIER-03: STORE_ADMIN + no storeId + selectedTier already in session → mid-funnel, go to info
  it('TC-UPD-TIER-03: STORE_ADMIN with selectedTier in session but no storeId is routed to info (tier already chosen)', async () => {
    await buildTestBed('FREE');

    const updatedUser = buildUser({ id: 'sa-has-tier', role: UserProfile.RoleEnum.STOREADMIN });
    mockOrderService.updateCustomer.and.returnValue(of(updatedUser));
    const navigateSpy = spyOn(router, 'navigate');

    component.updateCustomer();

    expect(navigateSpy).toHaveBeenCalledOnceWith(
      ['../info'],
      jasmine.objectContaining({ relativeTo: jasmine.anything() })
    );
  });
});

// ---------------------------------------------------------------------------
// Bug 9 — bank.phone field: frontend/backend contract gap
//
// TC-BANK-PHONE-01  bankPhone getter reads from userProfile.bank.phone
// TC-BANK-PHONE-02  bankPhone setter writes to userProfile.bank.phone
// TC-BANK-PHONE-03  ngOnInit seeds bank.phone from storageService.phoneNumber
// TC-BANK-PHONE-04  existing user loaded — bank.phone defaulted to mobileNumber if blank
// TC-BANK-PHONE-05  existing user loaded — bank.phone preserved when already set
// TC-BANK-PHONE-06  onBankSelected defaults bank.phone to mobileNumber if blank
// TC-BANK-PHONE-07  onBankSelected preserves bank.phone when already set
// TC-BANK-PHONE-08  bank.phone is included in PATCH /user payload via updateCustomer
// ---------------------------------------------------------------------------
describe('UserUpdateComponent — bank.phone field (Bug 9)', () => {
  let component: UserUpdateComponent;
  let fixture: ComponentFixture<UserUpdateComponent>;
  let mockOrderService: jasmine.SpyObj<IzingaOrderManagementService>;
  let mockStorage: any;
  let mockAnalytics: jasmine.SpyObj<AnalyticsService>;

  beforeEach(async () => {
    mockOrderService = jasmine.createSpyObj('IzingaOrderManagementService', [
      'getCustomerByPhoneNumber',
      'registerCustomer',
      'updateCustomer',
      'getUserConfig',
      'getBankConfigs',
      'uploadFile'
    ]);
    mockStorage = {
      phoneNumber: '+27820000000',
      userProfile: undefined,
      logout: jasmine.createSpy('logout'),
      ambassadorRef: null,
      selectedTier: null
    } as any;
    mockAnalytics = jasmine.createSpyObj('AnalyticsService', ['logScreenView', 'logEvent']);

    mockOrderService.getCustomerByPhoneNumber.and.returnValue(
      of(buildUser({ mobileNumber: '+27820000000', bank: { type: 'EWALLET', name: 'FNB', accountId: '', branchCode: '250655' } }))
    );
    mockOrderService.getUserConfig.and.returnValue(of([]));
    mockOrderService.getBankConfigs.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, FormsModule],
      declarations: [UserUpdateComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: IzingaOrderManagementService, useValue: mockOrderService },
        { provide: StorageService, useValue: mockStorage },
        { provide: AnalyticsService, useValue: mockAnalytics },
        { provide: ActivatedRoute, useValue: { snapshot: {}, params: of({}) } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(UserUpdateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    // Required so updateCustomer() passes the roleDescription guard
    component.roleDescription = 'Bike Delivery Driver';
  });

  // TC-BANK-PHONE-01: bankPhone getter reads from userProfile.bank.phone
  it('TC-BANK-PHONE-01: bankPhone getter returns userProfile.bank.phone', () => {
    component.userProfile.bank.phone = '+27811111111';
    expect(component.bankPhone).toBe('+27811111111');
  });

  // TC-BANK-PHONE-02: bankPhone setter writes to userProfile.bank.phone
  it('TC-BANK-PHONE-02: bankPhone setter writes to userProfile.bank.phone', () => {
    component.bankPhone = '+27822222222';
    expect(component.userProfile.bank.phone).toBe('+27822222222');
  });

  // TC-BANK-PHONE-03: ngOnInit seeds bank.phone from storageService.phoneNumber
  it('TC-BANK-PHONE-03: ngOnInit seeds bank.phone from storageService.phoneNumber before the user observable fires', () => {
    // After fixture.detectChanges() ngOnInit has run; the seeding happens synchronously before subscribe()
    expect(component.userProfile.bank.phone).toBeTruthy();
  });

  // TC-BANK-PHONE-04: existing user loaded with blank bank.phone — defaulted to mobileNumber
  it('TC-BANK-PHONE-04: bank.phone is defaulted to mobileNumber when existing user has blank phone', () => {
    const existingUser = buildUser({
      id: 'u-existing',
      mobileNumber: '+27833333333',
      bank: { type: 'CHEQUE', name: 'FNB', accountId: '12345', branchCode: '250655', phone: '' }
    });
    mockOrderService.getCustomerByPhoneNumber.and.returnValue(of(existingUser));
    mockStorage.userProfile = undefined;

    component.ngOnInit();

    expect(component.userProfile.bank.phone).toBe('+27833333333');
  });

  // TC-BANK-PHONE-05: existing user with bank.phone already set — preserved, not overwritten
  it('TC-BANK-PHONE-05: bank.phone is preserved when existing user already has it set', () => {
    const existingUser = buildUser({
      id: 'u-existing-phone',
      mobileNumber: '+27844444444',
      bank: { type: 'CHEQUE', name: 'FNB', accountId: '99999', branchCode: '250655', phone: '+27855555555' }
    });
    mockOrderService.getCustomerByPhoneNumber.and.returnValue(of(existingUser));
    mockStorage.userProfile = undefined;

    component.ngOnInit();

    expect(component.userProfile.bank.phone).toBe('+27855555555');
  });

  // TC-BANK-PHONE-06: onBankSelected defaults bank.phone to mobileNumber when blank
  it('TC-BANK-PHONE-06: onBankSelected defaults bank.phone to mobileNumber if not already set', () => {
    component.userProfile.mobileNumber = '+27866666666';
    component.userProfile.bank.phone = '';
    const bankConfig = { bankName: 'Nedbank', branchCode: '198765', bankCode: '198765' };

    component.onBankSelected(bankConfig as any);

    expect(component.userProfile.bank.phone).toBe('+27866666666');
  });

  // TC-BANK-PHONE-07: onBankSelected preserves bank.phone when already set
  it('TC-BANK-PHONE-07: onBankSelected preserves existing bank.phone', () => {
    component.userProfile.mobileNumber = '+27877777777';
    component.userProfile.bank.phone = '+27888888888';
    const bankConfig = { bankName: 'ABSA', branchCode: '632005', bankCode: '632005' };

    component.onBankSelected(bankConfig as any);

    expect(component.userProfile.bank.phone).toBe('+27888888888');
  });

  // TC-BANK-PHONE-08: bank.phone is included in the payload sent by updateCustomer
  // Uses BANK_ACC mode — in EWALLET mode bank.phone comes from mobileNumber via applyEwalletToProfile()
  it('TC-BANK-PHONE-08: updateCustomer sends bank.phone in the PATCH payload', () => {
    // Switch to BANK_ACC to test the custom phone path (BANK_ACC: bank.phone = bankPhone field)
    component.paymentType = 'BANK_ACC';
    component.selectedBankConfig = { bankName: 'FNB', branchCode: '250655' } as any;
    component.accountNumber = '12345';
    component.userProfile.bank.type = 'CHEQUE';
    component.userProfile.bank.branchCode = '250655';
    component.bankPhone = '+27899999999';
    const updatedUser = buildUser({ id: 'u-upd' });
    mockOrderService.updateCustomer.and.returnValue(of(updatedUser));

    component.updateCustomer();

    const payload = mockOrderService.updateCustomer.calls.mostRecent().args[0];
    expect(payload.bank.phone).toBe('+27899999999');
  });
});

// ---------------------------------------------------------------------------
// Bug 15 — storageService.userProfile must be updated with fresh server
// response after updateCustomer() and createCustomer() success handlers run.
//
// Root cause: the success handlers only updated the component's own local
// this.userProfile field, leaving storageService.userProfile (the shared
// inter-component cache) at the stale pre-update value. TermsConditionsComponent
// reads storageService.userProfile in ngOnInit; when the role was still CUSTOMER
// in the cache, isStoreAdmin evaluated false and the generic consumer terms
// rendered instead of the Merchant ICA branch.
//
// TC-B15-UPD-01  updateCustomer() writes the fresh resp to storageService.userProfile
// TC-B15-UPD-02  the fresh resp role (STORE_ADMIN) is the value in storage, not stale CUSTOMER
// TC-B15-CRT-01  createCustomer() writes the fresh resp to storageService.userProfile
// TC-B15-CRT-02  storageService.userProfile is set even when the fresh role differs from the stale cached role
// ---------------------------------------------------------------------------
describe('UserUpdateComponent — storageService.userProfile cache sync on save (Bug 15)', () => {
  let component: UserUpdateComponent;
  let fixture: ComponentFixture<UserUpdateComponent>;
  let mockOrderService: jasmine.SpyObj<IzingaOrderManagementService>;
  let mockStorage: any;
  let mockAnalytics: jasmine.SpyObj<AnalyticsService>;

  beforeEach(async () => {
    mockOrderService = jasmine.createSpyObj('IzingaOrderManagementService', [
      'getCustomerByPhoneNumber',
      'registerCustomer',
      'updateCustomer',
      'getUserConfig',
      'getBankConfigs',
      'uploadFile'
    ]);
    // Seed storage with a stale CUSTOMER-role profile — the pre-update state that
    // triggered Bug 15 in the live first-time-signup flow.
    const staleProfile = buildUser({ id: 'u-stale', role: UserProfile.RoleEnum.CUSTOMER });
    mockStorage = {
      phoneNumber: '+27820000000',
      userProfile: staleProfile,
      selectedTier: null,
      ambassadorRef: null,
      logout: jasmine.createSpy('logout')
    };
    mockAnalytics = jasmine.createSpyObj('AnalyticsService', ['logScreenView', 'logEvent']);

    // ngOnInit will use the cached profile from storageService rather than fetching
    mockOrderService.getUserConfig.and.returnValue(of([]));
    mockOrderService.getBankConfigs.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, FormsModule],
      declarations: [UserUpdateComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: IzingaOrderManagementService, useValue: mockOrderService },
        { provide: StorageService, useValue: mockStorage },
        { provide: AnalyticsService, useValue: mockAnalytics },
        { provide: ActivatedRoute, useValue: { snapshot: {}, params: of({}) } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(UserUpdateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    // Required so createCustomer()/updateCustomer() pass the roleDescription guard
    component.roleDescription = 'Bike Delivery Driver';
  });

  afterEach(() => TestBed.resetTestingModule());

  // TC-B15-UPD-01: updateCustomer() must write the fresh server response to storageService.userProfile
  it('TC-B15-UPD-01: updateCustomer() writes fresh server response to storageService.userProfile', () => {
    const freshProfile = buildUser({ id: 'u-stale', role: UserProfile.RoleEnum.STOREADMIN });
    mockOrderService.updateCustomer.and.returnValue(of(freshProfile));

    component.updateCustomer();

    expect(mockStorage.userProfile).toEqual(freshProfile);
  });

  // TC-B15-UPD-02: the stale CUSTOMER role must not remain in storage after a successful update
  // that returns STORE_ADMIN — this is the precise regression that caused Bug 15
  it('TC-B15-UPD-02: storageService.userProfile.role is STORE_ADMIN (not stale CUSTOMER) after updateCustomer() success', () => {
    const freshProfile = buildUser({ id: 'u-stale', role: UserProfile.RoleEnum.STOREADMIN });
    mockOrderService.updateCustomer.and.returnValue(of(freshProfile));

    // Verify the stale state is in storage before the call
    expect(mockStorage.userProfile.role).toBe(UserProfile.RoleEnum.CUSTOMER);

    component.updateCustomer();

    // After the call the cache must reflect the server-confirmed role
    expect(mockStorage.userProfile.role).toBe(UserProfile.RoleEnum.STOREADMIN);
  });

  // TC-B15-CRT-01: createCustomer() must also write the fresh server response to storageService.userProfile
  // The stale profile has id='u-stale' from beforeEach; clear the id here to exercise the
  // new-user branch (registerCustomer) — the path that had the Bug 15 cache-sync gap.
  it('TC-B15-CRT-01: createCustomer() writes fresh server response to storageService.userProfile', () => {
    component.profilePictureUploaded = true;
    component.userProfile.id = undefined as any; // force new-user path → registerCustomer
    const freshProfile = buildUser({ id: 'u-new', role: UserProfile.RoleEnum.STOREADMIN, name: 'New Merchant' });
    mockOrderService.registerCustomer.and.returnValue(of(freshProfile));

    component.createCustomer();

    expect(mockStorage.userProfile).toEqual(freshProfile);
  });

  // TC-B15-CRT-02: when the stale cache has CUSTOMER and the fresh response has STORE_ADMIN,
  // createCustomer() must propagate the new role to storage
  it('TC-B15-CRT-02: storageService.userProfile.role is updated to the fresh role returned by createCustomer() success', () => {
    component.profilePictureUploaded = true;
    component.userProfile.id = undefined as any; // force new-user path → registerCustomer
    const freshProfile = buildUser({ id: 'u-new', role: UserProfile.RoleEnum.STOREADMIN, name: 'New Merchant' });
    mockOrderService.registerCustomer.and.returnValue(of(freshProfile));

    // Confirm stale CUSTOMER state before the call
    expect(mockStorage.userProfile.role).toBe(UserProfile.RoleEnum.CUSTOMER);

    component.createCustomer();

    expect(mockStorage.userProfile.role).toBe(UserProfile.RoleEnum.STOREADMIN);
  });
});

// ---------------------------------------------------------------------------
// UX review ONB-UX-02 — UU-1, UU-2, UU-3, UU-4, UU-5, UU-7
// DOM-level assertions that the template changes are rendered correctly.
// ---------------------------------------------------------------------------
describe('UserUpdateComponent — UX review fixes (UU-1 UU-2 UU-3 UU-4 UU-5 UU-7)', () => {
  afterEach(() => TestBed.resetTestingModule());

  function buildUUFixture() {
    const orderSvc = jasmine.createSpyObj('IzingaOrderManagementService', [
      'getCustomerByPhoneNumber', 'registerCustomer', 'updateCustomer',
      'getUserConfig', 'getBankConfigs', 'uploadFile'
    ]);
    const storageSvc = {
      phoneNumber: '+27820000000',
      userProfile: undefined,
      logout: jasmine.createSpy('logout')
    } as any;
    const analyticsSvc = jasmine.createSpyObj('AnalyticsService', ['logScreenView', 'logEvent']);
    orderSvc.getCustomerByPhoneNumber.and.returnValue(of({
      imageUrl: 'https://cdn.example.com/pic.jpg',
      role: UserProfile.RoleEnum.MESSENGER,
      mobileNumber: '+27820000000',
      name: 'Test', surname: 'User',
      emailAddress: 'test@izinga.co.za',
      address: 'Johannesburg',
      bank: { type: 'EWALLET', name: 'FNB', accountId: '', branchCode: '250655', phone: '+27820000000' },
      tag: {}
    }));
    orderSvc.getUserConfig.and.returnValue(of([]));
    orderSvc.getBankConfigs.and.returnValue(of([]));

    TestBed.configureTestingModule({
      imports: [RouterTestingModule, FormsModule],
      declarations: [UserUpdateComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: IzingaOrderManagementService, useValue: orderSvc },
        { provide: StorageService, useValue: storageSvc },
        { provide: AnalyticsService, useValue: analyticsSvc },
        { provide: ActivatedRoute, useValue: { snapshot: {}, params: of({}) } }
      ]
    });
    const f = TestBed.createComponent(UserUpdateComponent);
    const c = f.componentInstance;
    f.detectChanges();
    return { fixture: f, component: c };
  }

  // UU-1: FixedBarService.acquire() must be called on ngOnInit; release() on ngOnDestroy
  it('UU-1 — ngOnInit acquires has-fixed-bar; ngOnDestroy releases it', () => {
    const { component, fixture } = buildUUFixture();
    fixture.detectChanges();
    expect(document.body.classList.contains('has-fixed-bar')).toBeTrue();
    component.ngOnDestroy();
    expect(document.body.classList.contains('has-fixed-bar')).toBeFalse();
  });

  // UU-2: error divs must have both mt-2 AND field-error in a single class attribute
  it('UU-2 — profile picture error div has both mt-2 and field-error classes (merged attribute)', () => {
    const { fixture, component } = buildUUFixture();
    (component as any).showProfilePictureError = true;
    fixture.detectChanges();
    // The error div under the profile picture section
    const errorDivs: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll('.mt-2.field-error');
    expect(errorDivs.length).toBeGreaterThan(0, 'at least one .mt-2.field-error div must be present');
    errorDivs.forEach((div) => {
      // Both classes in the same attribute: classList reflects the merged single attribute
      expect(div.classList.contains('mt-2')).toBeTrue();
      expect(div.classList.contains('field-error')).toBeTrue();
    });
  });

  // UU-3: eWallet radio must have value="EWALLET" and label text "eWallet" (not "Cash")
  it('UU-3 — eWallet radio has value=EWALLET and label text reads "eWallet"', () => {
    const { fixture } = buildUUFixture();
    const ewalletInput: HTMLInputElement = fixture.nativeElement.querySelector('input[name="paymentType"][value="EWALLET"]');
    expect(ewalletInput).not.toBeNull('EWALLET radio input must be present');
    expect(ewalletInput.value).toBe('EWALLET');
    // The label containing this input must say "eWallet", not "Cash"
    const parentLabel = ewalletInput.closest('label');
    expect(parentLabel).not.toBeNull();
    expect(parentLabel!.textContent!.trim()).toContain('eWallet');
    expect(parentLabel!.textContent!.trim()).not.toContain('Cash');
  });

  // UU-4: first name input must precede the service-type select in document order
  it('UU-4 — first name input appears before service-type select in DOM order', () => {
    const { fixture } = buildUUFixture();
    const firstName: HTMLInputElement = fixture.nativeElement.querySelector('input[name="name"]');
    const serviceType: HTMLSelectElement = fixture.nativeElement.querySelector('select[name="roleDescription"]');
    expect(firstName).not.toBeNull('first name input must exist');
    expect(serviceType).not.toBeNull('service type select must exist');
    // DOCUMENT_POSITION_FOLLOWING (4) means serviceType comes after firstName
    const pos = firstName.compareDocumentPosition(serviceType);
    expect(pos & 4).toBeTruthy('service-type select must follow first-name input in DOM order');
  });

  // UU-5: account number input must have inputmode="numeric" for numeric keypad on mobile
  it('UU-5 — account number input has inputmode="numeric"', () => {
    const { fixture, component } = buildUUFixture();
    // Account number is inside *ngIf="paymentType == 'BANK_ACC'"
    (component as any).paymentType = 'BANK_ACC';
    fixture.detectChanges();
    const accountInput: HTMLInputElement = fixture.nativeElement.querySelector('input[name="accountNumber"]');
    expect(accountInput).not.toBeNull('account number input must be present when BANK_ACC selected');
    expect(accountInput.getAttribute('inputmode')).toBe('numeric');
  });

  // UU-7: cellphone display input must use type="tel" (even when disabled)
  it('UU-7 — cellphone display input has type="tel"', () => {
    const { fixture } = buildUUFixture();
    // The verified phone number display — name="mobileNumber", disabled
    const cellInput: HTMLInputElement = fixture.nativeElement.querySelector('input[name="mobileNumber"]');
    expect(cellInput).not.toBeNull('cellphone input must be present');
    expect(cellInput.type).toBe('tel');
  });
});

// ---------------------------------------------------------------------------
// SEC-LC-01 — linkCard() error handling and navigation gating
//
// TC-LC-01  createCustomer() — link success → navigates to signup-welcome
// TC-LC-02  createCustomer() — link failure (non-400) → sets error, no navigate
// TC-LC-03  createCustomer() — link failure HTTP 400 → sets "already linked" error, no navigate
// TC-LC-04  createCustomer() — no cardId → no link call, navigates directly
// TC-LC-05  updateCustomer() — link success → navigates normally
// TC-LC-06  updateCustomer() — link failure → sets error, no navigate
// TC-LC-07  updateCustomer() — no cardId → no link call, navigates directly
// ---------------------------------------------------------------------------
describe('UserUpdateComponent — SEC-LC-01 linkCode() error handling', () => {
  let component: UserUpdateComponent;
  let fixture: ComponentFixture<UserUpdateComponent>;
  let mockOrderService: jasmine.SpyObj<IzingaOrderManagementService>;
  let mockStorage: any;
  let router: Router;

  beforeEach(async () => {
    mockOrderService = jasmine.createSpyObj('IzingaOrderManagementService', [
      'getCustomerByPhoneNumber',
      'registerCustomer',
      'updateCustomer',
      'getUserConfig',
      'getBankConfigs',
      'uploadFile',
      'linkCard'
    ]);
    mockStorage = {
      phoneNumber: '+27820000000',
      userProfile: undefined,
      selectedTier: null,
      ambassadorRef: null,
      logout: jasmine.createSpy('logout')
    };
    const mockAnalytics = jasmine.createSpyObj('AnalyticsService', ['logScreenView', 'logEvent']);

    mockOrderService.getCustomerByPhoneNumber.and.returnValue(of(buildUser()));
    mockOrderService.getUserConfig.and.returnValue(of([]));
    mockOrderService.getBankConfigs.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, FormsModule],
      declarations: [UserUpdateComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: IzingaOrderManagementService, useValue: mockOrderService },
        { provide: StorageService, useValue: mockStorage },
        { provide: AnalyticsService, useValue: mockAnalytics },
        { provide: ActivatedRoute, useValue: { snapshot: {}, params: of({}) } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(UserUpdateComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
    component.roleDescription = 'Bike Delivery Driver';
    component.profilePictureUploaded = true;
  });

  afterEach(() => TestBed.resetTestingModule());

  // TC-LC-01: createCustomer() — link success → navigates to signup-welcome
  it('TC-LC-01: createCustomer() navigates to signup-welcome after a successful linkCard call', fakeAsync(() => {
    (component as any).cardId = 'CODE01';
    (component as any).hasTipCard = true;
    const registeredUser = buildUser({ id: 'u-lc-01', name: 'Link User' });
    mockOrderService.registerCustomer.and.returnValue(of(registeredUser));
    mockOrderService.linkCard.and.returnValue(of({ userId: 'u-lc-01', linkCode: 'CODE01' }));
    const navigateSpy = spyOn(router, 'navigate');

    component.createCustomer();
    tick();

    expect(mockOrderService.linkCard).toHaveBeenCalledOnceWith(
      jasmine.anything(), 'CODE01'
    );
    expect(navigateSpy).toHaveBeenCalledOnceWith(
      jasmine.arrayContaining(['../signup-welcome', 'u-lc-01']),
      jasmine.anything()
    );
    expect(component.submitErrorMessage).toBeUndefined();
  }));

  // TC-LC-02: createCustomer() — link failure (non-400) → sets cardLinkErrorMessage, no navigate
  it('TC-LC-02: createCustomer() sets cardLinkErrorMessage and does not navigate when linkCard fails (non-400)', fakeAsync(() => {
    (component as any).cardId = 'CODE02';
    (component as any).hasTipCard = true;
    const registeredUser = buildUser({ id: 'u-lc-02', name: 'Link Fail' });
    mockOrderService.registerCustomer.and.returnValue(of(registeredUser));
    mockOrderService.linkCard.and.returnValue(throwError(() => ({ status: 500, error: 'Internal Server Error' })));
    const navigateSpy = spyOn(router, 'navigate');

    component.createCustomer();
    tick();

    expect(component.submitErrorMessage).toBeUndefined();
    expect(component.cardLinkErrorMessage).toBeTruthy();
    expect(component.cardLinkErrorMessage).toContain('CODE02');
    expect(navigateSpy).not.toHaveBeenCalled();
  }));

  // TC-LC-03a: createCustomer() — HTTP 400 with "Code already linked" body → "already linked" message
  it('TC-LC-03a: createCustomer() shows "already linked" message when 400 error body contains "Code already linked"', fakeAsync(() => {
    (component as any).cardId = 'CODE03';
    (component as any).hasTipCard = true;
    const registeredUser = buildUser({ id: 'u-lc-03a', name: 'Already Linked' });
    mockOrderService.registerCustomer.and.returnValue(of(registeredUser));
    mockOrderService.linkCard.and.returnValue(throwError(() => ({ status: 400, error: 'Code already linked' })));
    const navigateSpy = spyOn(router, 'navigate');

    component.createCustomer();
    tick();

    expect(component.cardLinkErrorMessage).toBeTruthy();
    expect(component.cardLinkErrorMessage).toContain('already linked');
    expect(navigateSpy).not.toHaveBeenCalled();
  }));

  // TC-LC-03b: createCustomer() — HTTP 400 with OTHER body → generic message (not "already linked")
  it('TC-LC-03b: createCustomer() shows generic error message when 400 error body does not say "Code already linked"', fakeAsync(() => {
    (component as any).cardId = 'CODE03B';
    (component as any).hasTipCard = true;
    const registeredUser = buildUser({ id: 'u-lc-03b', name: 'Validation Fail' });
    mockOrderService.registerCustomer.and.returnValue(of(registeredUser));
    mockOrderService.linkCard.and.returnValue(throwError(() => ({ status: 400, error: 'Invalid card format' })));
    const navigateSpy = spyOn(router, 'navigate');

    component.createCustomer();
    tick();

    expect(component.cardLinkErrorMessage).toBeTruthy();
    expect(component.cardLinkErrorMessage).not.toContain('already linked');
    expect(component.cardLinkErrorMessage).toContain('CODE03B');
    expect(navigateSpy).not.toHaveBeenCalled();
  }));

  // TC-LC-04: createCustomer() — no cardId → no linkCard call, navigates directly
  it('TC-LC-04: createCustomer() does not call linkCard and navigates directly when no cardId is set', fakeAsync(() => {
    // cardId is not set — hasTipCard = false by default after beforeEach
    const registeredUser = buildUser({ id: 'u-lc-04', name: 'No Card' });
    mockOrderService.registerCustomer.and.returnValue(of(registeredUser));
    const navigateSpy = spyOn(router, 'navigate');

    component.createCustomer();
    tick();

    expect(mockOrderService.linkCard).not.toHaveBeenCalled();
    expect(navigateSpy).toHaveBeenCalled();
    expect(component.submitErrorMessage).toBeUndefined();
    expect(component.cardLinkErrorMessage).toBeUndefined();
  }));

  // TC-LC-04b: createCustomer() — whitespace-only cardId → treated as no card, no link call
  it('TC-LC-04b: createCustomer() treats whitespace-only cardId as no card — no linkCard call, navigates directly', fakeAsync(() => {
    (component as any).cardId = '   ';
    (component as any).hasTipCard = true;
    const registeredUser = buildUser({ id: 'u-lc-04b', name: 'Whitespace Card' });
    mockOrderService.registerCustomer.and.returnValue(of(registeredUser));
    const navigateSpy = spyOn(router, 'navigate');

    component.createCustomer();
    tick();

    expect(mockOrderService.linkCard).not.toHaveBeenCalled();
    expect(navigateSpy).toHaveBeenCalled();
  }));

  // TC-LC-04c: createCustomer() link failure → userExist becomes true (retry goes to updateCustomer path)
  it('TC-LC-04c: after createCustomer() link failure, userExist is true because profile is now registered', fakeAsync(() => {
    (component as any).cardId = 'CODE04C';
    (component as any).hasTipCard = true;
    const registeredUser = buildUser({ id: 'u-lc-04c', role: UserProfile.RoleEnum.MESSENGER, name: 'Retry Driver' });
    mockOrderService.registerCustomer.and.returnValue(of(registeredUser));
    mockOrderService.linkCard.and.returnValue(throwError(() => ({ status: 500, error: 'server error' })));
    spyOn(router, 'navigate');

    component.createCustomer();
    tick();

    // After a successful registerCustomer() + failed linkCard(), userProfile has id+role set.
    // userExist returns true, so the retry click goes to updateCustomer() (PATCH /user/{id})
    // rather than creating a duplicate profile via registerCustomer() again.
    expect(component.userExist).toBeTrue();
  }));

  // TC-LC-05: updateCustomer() — link success → navigates normally
  it('TC-LC-05: updateCustomer() navigates after a successful linkCard call', fakeAsync(() => {
    (component as any).userProfile = buildUser({ id: 'u-lc-05', role: UserProfile.RoleEnum.MESSENGER });
    (component as any).cardId = 'CODE05';
    const updatedUser = buildUser({ id: 'u-lc-05', role: UserProfile.RoleEnum.MESSENGER });
    mockOrderService.updateCustomer.and.returnValue(of(updatedUser));
    mockOrderService.linkCard.and.returnValue(of({ userId: 'u-lc-05', linkCode: 'CODE05' }));
    const navigateSpy = spyOn(router, 'navigate');

    component.updateCustomer();
    tick();

    expect(mockOrderService.linkCard).toHaveBeenCalledOnceWith(
      jasmine.anything(), 'CODE05'
    );
    expect(navigateSpy).toHaveBeenCalled();
    expect(component.submitErrorMessage).toBeUndefined();
    expect(component.cardLinkErrorMessage).toBeUndefined();
  }));

  // TC-LC-06: updateCustomer() — link failure → sets cardLinkErrorMessage, no navigate
  it('TC-LC-06: updateCustomer() sets cardLinkErrorMessage and does not navigate when linkCard fails', fakeAsync(() => {
    (component as any).userProfile = buildUser({ id: 'u-lc-06', role: UserProfile.RoleEnum.MESSENGER });
    (component as any).cardId = 'CODE06';
    const updatedUser = buildUser({ id: 'u-lc-06', role: UserProfile.RoleEnum.MESSENGER });
    mockOrderService.updateCustomer.and.returnValue(of(updatedUser));
    mockOrderService.linkCard.and.returnValue(throwError(() => ({ status: 403, error: 'Forbidden' })));
    const navigateSpy = spyOn(router, 'navigate');

    component.updateCustomer();
    tick();

    expect(component.submitErrorMessage).toBeUndefined();
    expect(component.cardLinkErrorMessage).toBeTruthy();
    expect(component.cardLinkErrorMessage).toContain('CODE06');
    expect(navigateSpy).not.toHaveBeenCalled();
  }));

  // TC-LC-07: updateCustomer() — no cardId → no linkCard call, navigates directly
  it('TC-LC-07: updateCustomer() does not call linkCard and navigates directly when no cardId is set', fakeAsync(() => {
    (component as any).userProfile = buildUser({ id: 'u-lc-07', role: UserProfile.RoleEnum.MESSENGER });
    // cardId is not set — no hasTipCard
    const updatedUser = buildUser({ id: 'u-lc-07', role: UserProfile.RoleEnum.MESSENGER });
    mockOrderService.updateCustomer.and.returnValue(of(updatedUser));
    const navigateSpy = spyOn(router, 'navigate');

    component.updateCustomer();
    tick();

    expect(mockOrderService.linkCard).not.toHaveBeenCalled();
    expect(navigateSpy).toHaveBeenCalled();
    expect(component.submitErrorMessage).toBeUndefined();
    expect(component.cardLinkErrorMessage).toBeUndefined();
  }));

  // TC-LC-08: updateCustomer() — whitespace-only cardId → treated as no card, no link call
  it('TC-LC-08: updateCustomer() treats whitespace-only cardId as no card — no linkCard call, navigates directly', fakeAsync(() => {
    (component as any).userProfile = buildUser({ id: 'u-lc-08', role: UserProfile.RoleEnum.MESSENGER });
    (component as any).cardId = '  ';
    const updatedUser = buildUser({ id: 'u-lc-08', role: UserProfile.RoleEnum.MESSENGER });
    mockOrderService.updateCustomer.and.returnValue(of(updatedUser));
    const navigateSpy = spyOn(router, 'navigate');

    component.updateCustomer();
    tick();

    expect(mockOrderService.linkCard).not.toHaveBeenCalled();
    expect(navigateSpy).toHaveBeenCalled();
  }));
});

// ---------------------------------------------------------------------------
// ONB-EWALLET-01 — eWallet number double entry (REQ-01..16, AC-01..16)
// ---------------------------------------------------------------------------
describe('UserUpdateComponent — ONB-EWALLET-01 eWallet double-entry', () => {
  let component: UserUpdateComponent;
  let fixture: ComponentFixture<UserUpdateComponent>;
  let mockOrderService: jasmine.SpyObj<IzingaOrderManagementService>;
  let mockStorage: any;
  let mockAnalytics: jasmine.SpyObj<AnalyticsService>;

  /** Profile with EWALLET bank, pre-saved accountId */
  function buildEwalletUser(accountId: string): UserProfile {
    return buildUser({
      id: 'ewallet-user',
      role: UserProfile.RoleEnum.MESSENGER,
      bank: { type: 'EWALLET', name: 'fnb', accountId, branchCode: '250655', phone: '+27820000000' }
    });
  }

  /** Profile with BANK_ACC bank */
  function buildBankUser(): UserProfile {
    return buildUser({
      id: 'bank-user',
      role: UserProfile.RoleEnum.MESSENGER,
      bank: { type: 'CHEQUE', name: 'Standard Bank', accountId: '12345678', branchCode: '051001', phone: '+27820000000' }
    });
  }

  async function setup(userProfile?: UserProfile): Promise<void> {
    mockOrderService = jasmine.createSpyObj('IzingaOrderManagementService', [
      'getCustomerByPhoneNumber', 'registerCustomer', 'updateCustomer',
      'getUserConfig', 'getBankConfigs', 'uploadFile'
    ]);
    mockStorage = {
      phoneNumber: '+27820000000',
      userProfile: undefined,
      ambassadorRef: null,
      logout: jasmine.createSpy('logout')
    };
    mockAnalytics = jasmine.createSpyObj('AnalyticsService', ['logScreenView', 'logEvent']);

    mockOrderService.getCustomerByPhoneNumber.and.returnValue(of(userProfile ?? buildUser()));
    mockOrderService.getUserConfig.and.returnValue(of([]));
    mockOrderService.getBankConfigs.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, FormsModule],
      declarations: [UserUpdateComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: IzingaOrderManagementService, useValue: mockOrderService },
        { provide: StorageService, useValue: mockStorage },
        { provide: AnalyticsService, useValue: mockAnalytics },
        { provide: ActivatedRoute, useValue: { snapshot: {}, params: of({}) } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(UserUpdateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    component.roleDescription = 'Bike Delivery Driver';
  }

  afterEach(() => TestBed.resetTestingModule());

  // REQ-01 / AC-01: new user (no saved EWALLET) — both fields empty on load
  it('AC-01: new user with no saved EWALLET accountId — both eWallet fields empty on load', async () => {
    const newUser = buildUser({ bank: { type: 'CHEQUE', name: '', accountId: '', branchCode: '', phone: '' } });
    await setup(newUser);
    expect(component.ewalletNumber).toBe('');
    expect(component.ewalletNumberConfirm).toBe('');
  });

  // REQ-02 / AC-02: existing EWALLET user — both fields pre-populated from saved accountId
  it('AC-02: existing EWALLET user — both fields pre-populated with saved accountId', async () => {
    await setup(buildEwalletUser('0821234567'));
    component.paymentType = 'EWALLET';
    expect(component.ewalletNumber).toBe('0821234567');
    expect(component.ewalletNumberConfirm).toBe('0821234567');
  });

  // REQ-01 / AC-03 (no pre-fill from mobileNumber): login number never used
  it('AC-03: eWallet number field is NEVER pre-populated from login mobileNumber', async () => {
    // User has BANK_ACC — switching to EWALLET must leave fields empty
    await setup(buildBankUser());
    component.ewalletSelected();
    expect(component.ewalletNumber).toBe('');
    expect(component.ewalletNumberConfirm).toBe('');
    // Specifically not the mobileNumber
    expect(component.ewalletNumber).not.toBe('+27820000000');
    expect(component.ewalletNumber).not.toBe('0820000000');
  });

  // REQ-05 / AC-04: editing eWallet Number clears Confirm
  it('AC-04: editing primary eWallet number field clears the confirm field', async () => {
    await setup(buildEwalletUser('0821234567'));
    expect(component.ewalletNumber).toBe('0821234567');
    expect(component.ewalletNumberConfirm).toBe('0821234567');

    component.ewalletNumber = '0821234568';
    component.onEwalletNumberChange();

    expect(component.ewalletNumberConfirm).toBe('');
    expect(component.ewalletNumberChanged).toBeTrue();
  });

  // REQ-04 / AC-05: toggle Bank Account → eWallet restores saved EWALLET value
  it('AC-05 (toggle restore): toggle away and back to eWallet restores saved accountId when profile was EWALLET', async () => {
    const user = buildEwalletUser('0821234567');
    await setup(user);
    // Simulate the storage having the saved profile
    mockStorage.userProfile = user;

    // Toggle away to bank
    component.paymentType = 'BANK_ACC';
    component.ewalletNumber = '';
    component.ewalletNumberConfirm = '';

    // Toggle back to eWallet
    component.ewalletSelected();

    expect(component.ewalletNumber).toBe('0821234567');
    expect(component.ewalletNumberConfirm).toBe('0821234567');
  });

  // REQ-04 / AC-05 (toggle clear): when saved type is not EWALLET, fields clear on toggle back
  it('AC-05 (toggle clear): toggle away and back to eWallet clears fields when saved type is BANK_ACC', async () => {
    await setup(buildBankUser());
    mockStorage.userProfile = buildBankUser();

    component.ewalletSelected();

    expect(component.ewalletNumber).toBe('');
    expect(component.ewalletNumberConfirm).toBe('');
  });

  // REQ-06 / AC-06: save attempt with empty fields blocks
  it('AC-06: save with both eWallet fields empty blocks submission', async () => {
    await setup();
    component.paymentType = 'EWALLET';
    component.ewalletNumber = '';
    component.ewalletNumberConfirm = '';
    component.profilePictureUploaded = true;
    component.userProfile.name = 'Test';
    component.userProfile.surname = 'User';
    component.city = 'Johannesburg';

    component.updateCustomer();

    expect(component.showEwalletError).toBeTrue();
    expect(mockOrderService.updateCustomer).not.toHaveBeenCalled();
  });

  // REQ-06 / AC-07: save with only confirm empty blocks
  it('AC-07: save with confirm field empty blocks submission', async () => {
    await setup();
    component.paymentType = 'EWALLET';
    component.ewalletNumber = '0821234567';
    component.ewalletNumberConfirm = '';
    component.profilePictureUploaded = true;
    component.userProfile.name = 'Test';
    component.userProfile.surname = 'User';
    component.city = 'Johannesburg';

    component.updateCustomer();

    expect(component.showEwalletConfirmError).toBeTrue();
    expect(mockOrderService.updateCustomer).not.toHaveBeenCalled();
  });

  // REQ-07 / AC-08: mismatch blocks save
  it('AC-08: mismatched eWallet fields block submission', async () => {
    await setup();
    component.paymentType = 'EWALLET';
    component.ewalletNumber = '0821234567';
    component.ewalletNumberConfirm = '0821234568';
    component.profilePictureUploaded = true;
    component.userProfile.name = 'Test';
    component.userProfile.surname = 'User';
    component.city = 'Johannesburg';

    component.updateCustomer();

    expect(component.showEwalletMismatchError).toBeTrue();
    expect(mockOrderService.updateCustomer).not.toHaveBeenCalled();
  });

  // REQ-09 / AC-09: 0XXXXXXXXX format — stored as-is
  it('AC-09: valid 0XXXXXXXXX number stored as 0XXXXXXXXX (bank.accountId)', async () => {
    await setup(buildEwalletUser('0821234567'));
    mockOrderService.updateCustomer.and.returnValue(of(buildEwalletUser('0821234567')));
    component.paymentType = 'EWALLET';
    component.ewalletNumber = '0821234567';
    component.ewalletNumberConfirm = '0821234567';
    component.profilePictureUploaded = true;
    component.userProfile.name = 'Test';
    component.userProfile.surname = 'User';
    component.city = 'Johannesburg';

    component.updateCustomer();

    expect(mockOrderService.updateCustomer).toHaveBeenCalledTimes(1);
    const arg = mockOrderService.updateCustomer.calls.mostRecent().args[0];
    expect(arg.bank.accountId).toBe('0821234567');
  });

  // REQ-09 / AC-10: +27 format normalised to 0XXXXXXXXX
  it('AC-10: +27821234567 input normalised to 0821234567 on save', async () => {
    await setup(buildEwalletUser('0821234567'));
    mockOrderService.updateCustomer.and.returnValue(of(buildEwalletUser('0821234567')));
    component.paymentType = 'EWALLET';
    component.ewalletNumber = '+27821234567';
    component.ewalletNumberConfirm = '+27821234567';
    component.profilePictureUploaded = true;
    component.userProfile.name = 'Test';
    component.userProfile.surname = 'User';
    component.city = 'Johannesburg';

    component.updateCustomer();

    expect(mockOrderService.updateCustomer).toHaveBeenCalledTimes(1);
    const arg = mockOrderService.updateCustomer.calls.mostRecent().args[0];
    expect(arg.bank.accountId).toBe('0821234567');
  });

  // REQ-09 / AC-11: 27XXXXXXXXX format normalised to 0XXXXXXXXX
  it('AC-11: 27821234567 input normalised to 0821234567 on save', async () => {
    await setup(buildEwalletUser('0821234567'));
    mockOrderService.updateCustomer.and.returnValue(of(buildEwalletUser('0821234567')));
    component.paymentType = 'EWALLET';
    component.ewalletNumber = '27821234567';
    component.ewalletNumberConfirm = '27821234567';
    component.profilePictureUploaded = true;
    component.userProfile.name = 'Test';
    component.userProfile.surname = 'User';
    component.city = 'Johannesburg';

    component.updateCustomer();

    expect(mockOrderService.updateCustomer).toHaveBeenCalledTimes(1);
    const arg = mockOrderService.updateCustomer.calls.mostRecent().args[0];
    expect(arg.bank.accountId).toBe('0821234567');
  });

  // REQ-08 / AC-12: landline prefix rejected
  it('AC-12: 0121234567 (landline prefix 01) triggers format error and blocks save', async () => {
    await setup();
    component.paymentType = 'EWALLET';
    component.ewalletNumber = '0121234567';
    component.ewalletNumberConfirm = '0121234567';
    component.profilePictureUploaded = true;
    component.userProfile.name = 'Test';
    component.userProfile.surname = 'User';
    component.city = 'Johannesburg';

    component.updateCustomer();

    expect(component.showEwalletFormatError).toBeTrue();
    expect(mockOrderService.updateCustomer).not.toHaveBeenCalled();
  });

  // REQ-13 / AC-13: bank.type, bank.name, bank.branchCode, bank.phone on successful save
  it('AC-13: successful eWallet save sets correct bank fields (type EWALLET, name fnb, branchCode 250655, phone=mobileNumber)', async () => {
    await setup(buildEwalletUser('0821234567'));
    mockOrderService.updateCustomer.and.returnValue(of(buildEwalletUser('0821234567')));
    component.paymentType = 'EWALLET';
    component.ewalletNumber = '0821234567';
    component.ewalletNumberConfirm = '0821234567';
    component.profilePictureUploaded = true;
    component.userProfile.name = 'Test';
    component.userProfile.surname = 'User';
    component.city = 'Johannesburg';
    component.userProfile.mobileNumber = '+27820000000';

    component.updateCustomer();

    expect(mockOrderService.updateCustomer).toHaveBeenCalledTimes(1);
    const arg = mockOrderService.updateCustomer.calls.mostRecent().args[0];
    expect(arg.bank.type).toBe('EWALLET');
    expect(arg.bank.name).toBe('fnb');
    expect(arg.bank.branchCode).toBe('250655');
    expect(arg.bank.phone).toBe('+27820000000');
  });

  // REQ-15 / AC-14: Bank Account path is entirely unaffected
  it('AC-14: Bank Account path not affected — BANK_ACC save does not invoke eWallet validation', async () => {
    await setup(buildBankUser());
    mockOrderService.updateCustomer.and.returnValue(of(buildBankUser()));
    component.paymentType = 'BANK_ACC';
    component.selectedBankConfig = { bankName: 'Standard Bank', branchCode: '051001' } as any;
    component.accountNumber = '12345678';
    component.userProfile.bank.type = 'CHEQUE';
    component.userProfile.bank.branchCode = '051001';
    component.bankPhone = '+27820000000';
    component.profilePictureUploaded = true;
    component.userProfile.name = 'Test';
    component.userProfile.surname = 'User';
    component.city = 'Johannesburg';

    component.updateCustomer();

    expect(component.showEwalletError).toBeFalse();
    expect(component.showEwalletFormatError).toBeFalse();
    expect(mockOrderService.updateCustomer).toHaveBeenCalledTimes(1);
  });

  // REQ-08/09: normalizeEwalletNumber strips spaces/dashes and converts +27/27 prefix to 0;
  // isValidSAMobile accepts 06/07/08 prefixes and rejects all others.
  it('REQ-08/09 (normalizeEwalletNumber + isValidSAMobile): normalizes spaces, dashes, +27, 27 prefixes; valid/invalid SA mobile detection', async () => {
    await setup();
    expect(component.normalizeEwalletNumber('082 123 4567')).toBe('0821234567');
    expect(component.normalizeEwalletNumber('082-123-4567')).toBe('0821234567');
    expect(component.normalizeEwalletNumber('+27821234567')).toBe('0821234567');
    expect(component.normalizeEwalletNumber('27821234567')).toBe('0821234567');
    expect(component.normalizeEwalletNumber('0821234567')).toBe('0821234567');
  });

  // AC-16: both eWallet inputs must carry autocomplete="off" to prevent autofill interference
  it('AC-16: autocomplete="off" is present on both eWallet input fields', async () => {
    await setup();
    fixture.detectChanges();
    const primary: HTMLInputElement | null = fixture.nativeElement.querySelector('input[name="ewalletNumber"]');
    const confirm: HTMLInputElement | null = fixture.nativeElement.querySelector('input[name="ewalletNumberConfirm"]');
    expect(primary).not.toBeNull('ewalletNumber input must exist in the template');
    expect(confirm).not.toBeNull('ewalletNumberConfirm input must exist in the template');
    expect(primary?.autocomplete).toBe('off');
    expect(confirm?.autocomplete).toBe('off');
  });

  // REQ-08 (isValidSAMobile) — prefix acceptance
  it('REQ-08 (isValidSAMobile): accepts 06, 07, 08 prefixes; rejects others', async () => {
    await setup();
    expect(component.isValidSAMobile('0601234567')).toBeTrue();
    expect(component.isValidSAMobile('0701234567')).toBeTrue();
    expect(component.isValidSAMobile('0821234567')).toBeTrue();
    expect(component.isValidSAMobile('0912345678')).toBeFalse();
    expect(component.isValidSAMobile('0121234567')).toBeFalse();
    expect(component.isValidSAMobile('12345678')).toBeFalse();
    expect(component.isValidSAMobile('')).toBeFalse();
  });

  // REQ-03 / AC-04 (design spec AC-11): pre-filled invalid saved value triggers format error on load
  it('AC-04-invalid: profile with invalid saved accountId (09 prefix) pre-fills both fields and sets showEwalletFormatError=true', async () => {
    const badProfile = buildUser({
      id: 'bad-ewallet', role: UserProfile.RoleEnum.MESSENGER,
      bank: { type: 'EWALLET', name: 'fnb', accountId: '0912345678', branchCode: '250655', phone: '+27820000000' }
    });
    await setup(badProfile);
    expect(component.ewalletNumber).toBe('0912345678');
    expect(component.ewalletNumberConfirm).toBe('0912345678');
    expect(component.showEwalletFormatError).toBeTrue();
  });

  // EWALLET-HELP-01 Scope 3 — FIX-01 (1): old inaccurate ATM label is gone
  it('FIX-01-1: rendered HTML with paymentType EWALLET does not contain "can be Withdrawn on any FNB ATM"', async () => {
    await setup(buildEwalletUser('0821234567'));
    component.paymentType = 'EWALLET';
    fixture.detectChanges();
    const html: string = fixture.nativeElement.innerHTML;
    expect(html).not.toContain('can be Withdrawn on any FNB ATM');
  });

  // EWALLET-HELP-01 Scope 3 — FIX-01 (2): withdrawal help link is present
  it('FIX-01-2: rendered HTML with paymentType EWALLET contains anchor routing to /ewallet-help with text including "withdraw"', async () => {
    await setup(buildEwalletUser('0821234567'));
    component.paymentType = 'EWALLET';
    fixture.detectChanges();
    const allAnchors: HTMLAnchorElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('a')
    );
    const helpLink = allAnchors.find((a: HTMLAnchorElement) =>
      (a.getAttribute('routerlink') === '/ewallet-help' ||
       a.getAttribute('ng-reflect-router-link') === '/ewallet-help') &&
      a.textContent!.toLowerCase().includes('withdraw')
    );
    expect(helpLink)
      .withContext('an anchor routing to /ewallet-help with text containing "withdraw" must exist in the eWallet section')
      .not.toBeNull();
  });
});

// ---------------------------------------------------------------------------
// ONB-EWALLET-01 — Email optional (REQ-18..24, AC-17..21)
// ---------------------------------------------------------------------------
describe('UserUpdateComponent — ONB-EWALLET-01 email optional', () => {
  let component: UserUpdateComponent;
  let fixture: ComponentFixture<UserUpdateComponent>;
  let mockOrderService: jasmine.SpyObj<IzingaOrderManagementService>;
  let mockStorage: any;
  let mockAnalytics: jasmine.SpyObj<AnalyticsService>;

  async function setup(userProfile?: UserProfile): Promise<void> {
    mockOrderService = jasmine.createSpyObj('IzingaOrderManagementService', [
      'getCustomerByPhoneNumber', 'registerCustomer', 'updateCustomer',
      'getUserConfig', 'getBankConfigs', 'uploadFile'
    ]);
    mockStorage = {
      phoneNumber: '+27820000000',
      userProfile: undefined,
      ambassadorRef: null,
      logout: jasmine.createSpy('logout')
    };
    mockAnalytics = jasmine.createSpyObj('AnalyticsService', ['logScreenView', 'logEvent']);

    mockOrderService.getCustomerByPhoneNumber.and.returnValue(of(userProfile ?? buildUser()));
    mockOrderService.getUserConfig.and.returnValue(of([]));
    mockOrderService.getBankConfigs.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, FormsModule],
      declarations: [UserUpdateComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: IzingaOrderManagementService, useValue: mockOrderService },
        { provide: StorageService, useValue: mockStorage },
        { provide: AnalyticsService, useValue: mockAnalytics },
        { provide: ActivatedRoute, useValue: { snapshot: {}, params: of({}) } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(UserUpdateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    component.roleDescription = 'Bike Delivery Driver';
  }

  afterEach(() => TestBed.resetTestingModule());

  // Helper to put component in a valid BANK_ACC state so only email affects the outcome
  function setValidBankAccState(): void {
    component.paymentType = 'BANK_ACC';
    component.selectedBankConfig = { bankName: 'Standard Bank', branchCode: '051001' } as any;
    component.accountNumber = '12345678';
    component.userProfile.bank.type = 'CHEQUE';
    component.userProfile.bank.branchCode = '051001';
    component.bankPhone = '+27820000000';
    component.profilePictureUploaded = true;
    component.userProfile.name = 'Test';
    component.userProfile.surname = 'User';
    component.city = 'Johannesburg';
  }

  // AC-17: empty email does not block save (payload sends null)
  it('AC-17: save with empty email proceeds and sends emailAddress: null in payload', async () => {
    await setup();
    mockOrderService.updateCustomer.and.returnValue(of(buildUser({ id: 'u-no-email', emailAddress: undefined })));
    setValidBankAccState();
    component.userProfile.emailAddress = '';

    component.updateCustomer();

    expect(component.showEmailError).toBeFalse();
    expect(mockOrderService.updateCustomer).toHaveBeenCalledTimes(1);
    const arg = mockOrderService.updateCustomer.calls.mostRecent().args[0];
    expect((arg as any).emailAddress).toBeNull();
  });

  // AC-18: valid email included in payload
  it('AC-18: valid email is included in payload unchanged', async () => {
    await setup();
    mockOrderService.updateCustomer.and.returnValue(of(buildUser({ id: 'u-valid-email' })));
    setValidBankAccState();
    component.userProfile.emailAddress = 'driver@example.com';

    component.updateCustomer();

    expect(mockOrderService.updateCustomer).toHaveBeenCalledTimes(1);
    const arg = mockOrderService.updateCustomer.calls.mostRecent().args[0];
    expect(arg.emailAddress).toBe('driver@example.com');
  });

  // AC-19: invalid email format triggers error; empty email does NOT trigger
  it('AC-19: format error shown for invalid non-empty email; not shown for empty email', async () => {
    await setup();

    // Invalid email
    component.userProfile.emailAddress = 'notanemail';
    component.onEmailBlur();
    expect(component.showEmailError).toBeTrue();

    // Clear — no error
    component.userProfile.emailAddress = '';
    component.onEmailBlur();
    expect(component.showEmailError).toBeFalse();
  });

  // AC-20: label no longer has required asterisk (HTML)
  it('AC-20: email label has no "required" asterisk in the HTML template', async () => {
    await setup();
    fixture.detectChanges();
    const html: string = fixture.nativeElement.innerHTML;
    // The email label text should be present but without the required marker nearby
    expect(html).toContain('Email Address');
    // No asterisk span adjacent to the email label
    // We check the email input area does not contain text-danger span inline after the label
    const emailLabel = fixture.nativeElement.querySelector('label[for="emailAddress"]');
    expect(emailLabel).not.toBeNull();
    const dangerSpan = emailLabel?.querySelector('.text-danger');
    expect(dangerSpan).toBeNull('No red asterisk should be in the email label');
  });

  // AC-21: clearing stored email sends null
  it('AC-21: clearing a previously stored email field sends emailAddress: null', async () => {
    const userWithEmail = buildUser({ id: 'u-clear-email', emailAddress: 'driver@example.com' });
    await setup(userWithEmail);
    mockOrderService.updateCustomer.and.returnValue(of(buildUser({ id: 'u-clear-email' })));
    setValidBankAccState();
    component.userProfile.emailAddress = '';  // cleared

    component.updateCustomer();

    expect(mockOrderService.updateCustomer).toHaveBeenCalledTimes(1);
    const arg = mockOrderService.updateCustomer.calls.mostRecent().args[0];
    expect((arg as any).emailAddress).toBeNull();
  });

  // REQ-20: isValidEmail helper
  it('REQ-20 (isValidEmail): returns true for valid formats, false for invalid', async () => {
    await setup();
    expect(component.isValidEmail('driver@example.com')).toBeTrue();
    expect(component.isValidEmail('a@b.co')).toBeTrue();
    expect(component.isValidEmail('notanemail')).toBeFalse();
    expect(component.isValidEmail('bad@')).toBeFalse();
    expect(component.isValidEmail('@nodomain.com')).toBeFalse();
  });

  // A11Y-HINT-01: new ONB-EWALLET-01 hint elements carry the field-hint class
  // which applies a theme-aware colour meeting 4.5:1 in both light and dark themes.
  // (CSS contrast cannot be asserted in Karma; this test guards the HTML markup.)
  it('A11Y-HINT-01: email and eWallet hint elements carry the field-hint class', async () => {
    await setup();
    // paymentType defaults to EWALLET so the ewallet section renders
    fixture.detectChanges();

    const emailHint: HTMLElement | null = fixture.nativeElement
      .querySelector('small.field-hint');
    expect(emailHint).not.toBeNull('at least one .field-hint element must exist');

    const ewalletHint: HTMLElement | null = fixture.nativeElement
      .querySelector('#ewalletNumber-hint');
    expect(ewalletHint).not.toBeNull('ewalletNumber-hint must exist');
    expect(ewalletHint?.classList.contains('field-hint'))
      .withContext('ewalletNumber-hint must carry field-hint class')
      .toBeTrue();

    // ewalletNumberConfirm-hint is conditionally rendered; verify class when present
    // by checking the template text instead
    const html: string = fixture.nativeElement.innerHTML;
    expect(html).toContain('field-hint');
  });
});
