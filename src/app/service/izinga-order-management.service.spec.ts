import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';

import { IzingaOrderManagementService } from './izinga-order-management.service';
import { FirebaseService } from './firebase.service';
import { StoreProfile } from '../model/storeProfile';
import { environment } from 'src/environments/environment';

describe('IzingaOrderManagementService', () => {
  let service: IzingaOrderManagementService;
  let httpTestingController: HttpTestingController;

  // ADR-018: stub must provide getFirebaseIdToken() so that createStore() and
  // updateStore() — which now require a Bearer token — can complete in tests.
  const firebaseServiceStub = {
    getFirebaseIdToken: () => of('fake-firebase-token')
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        IzingaOrderManagementService,
        { provide: FirebaseService, useValue: firebaseServiceStub }
      ]
    });
    service = TestBed.inject(IzingaOrderManagementService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('createStore()', () => {
    const baseStoreProfile: StoreProfile = {
      id: 'store-001',
      name: 'Test Store',
      phone: '0821234567',
      description: 'A test store',
      address: '1 Main Road',
      type: 'RETAIL',
      active: true,
      categories: [],
      stock: [],
      businessHours: [],
      image: '',
      deliveryCost: 0,
      lat: 0,
      lng: 0,
      tags: [],
      minimumDeposit: 0,
      maximumDeliveryDistance: 0,
      availabilityStatus: 'AVAILABLE'
    } as unknown as StoreProfile;

    it('Test case 1: sends referralCode as a query param and strips it from the request body when referralCode is set', () => {
      const referralCode = 'REF-ABC123';
      const storeProfileWithReferral: StoreProfile = {
        ...baseStoreProfile,
        referralCode
      };

      service.createStore(storeProfileWithReferral).subscribe();

      const req = httpTestingController.expectOne(r =>
        r.url === `${environment.izingaUrl}/store` &&
        r.params.get('referralCode') === referralCode
      );

      expect(req.request.method).toBe('POST');
      expect(req.request.params.get('referralCode')).toBe(referralCode);
      expect(req.request.body['referralCode']).toBeUndefined();
      // ADR-018: Bearer token must be present on all store write calls.
      expect(req.request.headers.get('Authorization')).toBe('Bearer fake-firebase-token');

      req.flush({ ...baseStoreProfile, id: 'store-001' });
    });

    it('Test case 2: sends no referralCode query param when referralCode is absent on the store profile', () => {
      const storeProfileWithoutReferral: StoreProfile = { ...baseStoreProfile };
      // Ensure the field is not present at all
      delete (storeProfileWithoutReferral as any).referralCode;

      service.createStore(storeProfileWithoutReferral).subscribe();

      const req = httpTestingController.expectOne(`${environment.izingaUrl}/store`);

      expect(req.request.method).toBe('POST');
      expect(req.request.params.has('referralCode')).toBeFalse();
      expect(req.request.body['referralCode']).toBeUndefined();
      // ADR-018: Bearer token must be present on all store write calls.
      expect(req.request.headers.get('Authorization')).toBe('Bearer fake-firebase-token');

      req.flush({ ...baseStoreProfile, id: 'store-001' });
    });

    it('Test case 3: attaches Authorization Bearer header derived from Firebase token', () => {
      service.createStore(baseStoreProfile).subscribe();

      const req = httpTestingController.expectOne(`${environment.izingaUrl}/store`);

      expect(req.request.method).toBe('POST');
      expect(req.request.headers.get('Authorization')).toBe('Bearer fake-firebase-token');

      req.flush({ ...baseStoreProfile });
    });

    // AC-3 (ADR-018 QA): getFirebaseIdToken() failure must propagate to the caller — no silent swallow.
    it('Test case 4: propagates getFirebaseIdToken() error to the caller without making an HTTP request', (done) => {
      spyOn(firebaseServiceStub, 'getFirebaseIdToken').and.returnValue(throwError(() => new Error('auth/no-user')));

      service.createStore(baseStoreProfile).subscribe({
        next: () => fail('expected an error, not a success response'),
        error: (err: Error) => {
          expect(err.message).toBe('auth/no-user');
          done();
        }
      });
    });
  });

  // ADR-018: updateStore() now requires Firebase JWT — full coverage below.
  describe('updateStore()', () => {
    const storeProfile: StoreProfile = {
      id: 'store-002',
      name: 'Updated Store',
      phone: '0831234567',
      description: 'Updated description',
      address: '2 Main Road',
      type: 'RETAIL',
      active: true,
      categories: [],
      stock: [],
      businessHours: [],
      image: '',
      deliveryCost: 0,
      lat: 0,
      lng: 0,
      tags: [],
      minimumDeposit: 0,
      maximumDeliveryDistance: 0,
      availabilityStatus: 'AVAILABLE'
    } as unknown as StoreProfile;

    it('Test case 1: sends PATCH to /store/{id} with Authorization Bearer header', () => {
      service.updateStore(storeProfile).subscribe();

      const req = httpTestingController.expectOne(`${environment.izingaUrl}/store/${storeProfile.id}`);

      expect(req.request.method).toBe('PATCH');
      expect(req.request.headers.get('Authorization')).toBe('Bearer fake-firebase-token');

      req.flush({ ...storeProfile });
    });

    it('Test case 2: sends the full store profile as the PATCH request body', () => {
      service.updateStore(storeProfile).subscribe();

      const req = httpTestingController.expectOne(`${environment.izingaUrl}/store/${storeProfile.id}`);

      expect(req.request.body).toEqual(storeProfile);

      req.flush({ ...storeProfile });
    });

    it('Test case 3: targets the correct store id in the URL', () => {
      const differentStore = { ...storeProfile, id: 'store-999' };

      service.updateStore(differentStore as StoreProfile).subscribe();

      const req = httpTestingController.expectOne(`${environment.izingaUrl}/store/store-999`);

      expect(req.request.method).toBe('PATCH');

      req.flush({ ...differentStore });
    });

    // AC-3 (ADR-018 QA): getFirebaseIdToken() failure must propagate to the caller — no silent swallow.
    it('Test case 4: propagates getFirebaseIdToken() error to the caller without making an HTTP request', (done) => {
      spyOn(firebaseServiceStub, 'getFirebaseIdToken').and.returnValue(throwError(() => new Error('auth/no-user')));

      service.updateStore(storeProfile).subscribe({
        next: () => fail('expected an error, not a success response'),
        error: (err: Error) => {
          expect(err.message).toBe('auth/no-user');
          done();
        }
      });
    });
  });

  describe('getAllMessengersForStore()', () => {
    it('sends GET /user with role=MESSENGER, storeId and includePendingUsers=true', () => {
      const storeId = 'store-abc-123';

      service.getAllMessengersForStore(storeId).subscribe();

      const req = httpTestingController.expectOne(
        `${environment.izingaUrl}/user?role=MESSENGER&storeId=${storeId}&includePendingUsers=true`
      );
      expect(req.request.method).toBe('GET');
      req.flush([]);
    });

    it('returns the array of messengers from the response', () => {
      const storeId = 'store-abc-123';
      const messengers = [{ id: 'driver-1', name: 'Driver One' }] as any;
      let result: any;

      service.getAllMessengersForStore(storeId).subscribe(res => result = res);

      const req = httpTestingController.expectOne(
        `${environment.izingaUrl}/user?role=MESSENGER&storeId=${storeId}&includePendingUsers=true`
      );
      req.flush(messengers);

      expect(result).toEqual(messengers);
    });

    it('propagates HTTP errors to the caller', (done) => {
      const storeId = 'store-abc-123';

      service.getAllMessengersForStore(storeId).subscribe({
        next: () => fail('expected an error, not a success response'),
        error: (err) => {
          expect(err.status).toBe(500);
          done();
        }
      });

      const req = httpTestingController.expectOne(
        `${environment.izingaUrl}/user?role=MESSENGER&storeId=${storeId}&includePendingUsers=true`
      );
      req.flush('server error', { status: 500, statusText: 'Internal Server Error' });
    });
  });

  // BREACH-2026-002: updateCustomer() now requires Firebase JWT — full coverage below.
  describe('updateCustomer()', () => {
    const userProfile = { id: 'user-001', mobileNumber: '0821234567' } as any;

    it('Test case 1: sends PATCH to /user/{id} with Authorization, Content-Type and app-version headers and user profile as request body', () => {
      service.updateCustomer(userProfile).subscribe();

      const req = httpTestingController.expectOne(`${environment.izingaUrl}/user/${userProfile.id}`);

      expect(req.request.method).toBe('PATCH');
      expect(req.request.headers.get('Authorization')).toBe('Bearer fake-firebase-token');
      expect(req.request.headers.get('Content-Type')).toBe('application/json');
      expect(req.request.headers.get('app-version')).toBe(environment.appVersion);
      expect(req.request.body).toEqual(userProfile);

      req.flush({ ...userProfile });
    });

    // AC-3 (BREACH-2026-002): getFirebaseIdToken() failure must propagate to the caller — no silent swallow.
    it('Test case 2: propagates getFirebaseIdToken() error to the caller without making an HTTP request', (done) => {
      spyOn(firebaseServiceStub, 'getFirebaseIdToken').and.returnValue(throwError(() => new Error('auth/no-user')));

      service.updateCustomer(userProfile).subscribe({
        next: () => fail('expected an error, not a success response'),
        error: (err: Error) => {
          expect(err.message).toBe('auth/no-user');
          done();
        }
      });
    });
  });

  // BREACH-2026-002: deleteUser() now requires Firebase JWT — full coverage below.
  describe('deleteUser()', () => {
    const userId = 'user-002';

    it('Test case 1: sends DELETE to /user/{id} with Authorization Bearer header', () => {
      service.deleteUser(userId).subscribe();

      const req = httpTestingController.expectOne(`${environment.izingaUrl}/user/${userId}`);

      expect(req.request.method).toBe('DELETE');
      expect(req.request.headers.get('Authorization')).toBe('Bearer fake-firebase-token');

      req.flush(null);
    });

    // AC-3 (BREACH-2026-002): getFirebaseIdToken() failure must propagate to the caller — no silent swallow.
    it('Test case 2: propagates getFirebaseIdToken() error to the caller without making an HTTP request', (done) => {
      spyOn(firebaseServiceStub, 'getFirebaseIdToken').and.returnValue(throwError(() => new Error('auth/no-user')));

      service.deleteUser(userId).subscribe({
        next: () => fail('expected an error, not a success response'),
        error: (err: Error) => {
          expect(err.message).toBe('auth/no-user');
          done();
        }
      });
    });
  });

  // BREACH-2026-002: getPendingApprovals() now requires Firebase JWT — full coverage below.
  describe('getPendingApprovals()', () => {
    it('Test case 1: sends GET to /user/pending-approvals with Authorization Bearer header', () => {
      service.getPendingApprovals().subscribe();

      const req = httpTestingController.expectOne(`${environment.izingaUrl}/user/pending-approvals`);

      expect(req.request.method).toBe('GET');
      expect(req.request.headers.get('Authorization')).toBe('Bearer fake-firebase-token');

      req.flush([]);
    });

    // AC-3 (BREACH-2026-002): getFirebaseIdToken() failure must propagate — no silent swallow; console.error logged.
    it('Test case 2: propagates getFirebaseIdToken() error without making an HTTP request and calls console.error', (done) => {
      spyOn(console, 'error');
      spyOn(firebaseServiceStub, 'getFirebaseIdToken').and.returnValue(throwError(() => new Error('auth/no-user')));

      service.getPendingApprovals().subscribe({
        next: () => fail('expected an error, not a success response'),
        error: (err: Error) => {
          expect(err.message).toBe('auth/no-user');
          expect(console.error).toHaveBeenCalledWith('Error fetching pending approvals:', jasmine.any(Error));
          done();
        }
      });
    });

    it('Test case 3: propagates HTTP 401 error to the subscriber and calls console.error', (done) => {
      spyOn(console, 'error');

      service.getPendingApprovals().subscribe({
        next: () => fail('expected an error, not a success response'),
        error: (err) => {
          expect(err.status).toBe(401);
          expect(console.error).toHaveBeenCalledWith('Error fetching pending approvals:', jasmine.any(Object));
          done();
        }
      });

      const req = httpTestingController.expectOne(`${environment.izingaUrl}/user/pending-approvals`);
      req.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });
    });
  });

  // SEC-LC-01: linkCard() now requires Firebase JWT — full coverage below.
  describe('linkCard()', () => {
    const userProfile = { id: 'user-003', mobileNumber: '0821234567' } as any;
    const cardId = 'abc123';

    it('Test case 1: sends POST to /linkCode with Authorization Bearer header, uppercased linkCode, and correct userId', () => {
      service.linkCard(userProfile, cardId).subscribe();

      const req = httpTestingController.expectOne(`${environment.izingaUrl}/linkCode`);

      expect(req.request.method).toBe('POST');
      expect(req.request.headers.get('Authorization')).toBe('Bearer fake-firebase-token');
      expect(req.request.headers.get('Content-Type')).toBe('application/json');
      expect(req.request.headers.get('app-version')).toBe(environment.appVersion);
      expect(req.request.body.linkCode).toBe(cardId.toUpperCase());
      expect(req.request.body.userId).toBe(userProfile.id);

      req.flush({ userId: userProfile.id, linkCode: cardId.toUpperCase() });
    });

    it('Test case 2: trims whitespace and uppercases the cardId', () => {
      service.linkCard(userProfile, '  mIxEdCaSe  ').subscribe();

      const req = httpTestingController.expectOne(`${environment.izingaUrl}/linkCode`);
      expect(req.request.body.linkCode).toBe('MIXEDCASE');

      req.flush({ userId: userProfile.id, linkCode: 'MIXEDCASE' });
    });

    it('Test case 3: propagates getFirebaseIdToken() error to the caller without making an HTTP request', (done) => {
      spyOn(firebaseServiceStub, 'getFirebaseIdToken').and.returnValue(throwError(() => new Error('auth/no-user')));

      service.linkCard(userProfile, cardId).subscribe({
        next: () => fail('expected an error, not a success response'),
        error: (err: Error) => {
          expect(err.message).toBe('auth/no-user');
          done();
        }
      });
    });

    it('Test case 4: propagates HTTP 400 error to the caller', (done) => {
      service.linkCard(userProfile, cardId).subscribe({
        next: () => fail('expected an error, not a success response'),
        error: (err) => {
          expect(err.status).toBe(400);
          done();
        }
      });

      const req = httpTestingController.expectOne(`${environment.izingaUrl}/linkCode`);
      req.flush('Code already linked', { status: 400, statusText: 'Bad Request' });
    });
  });

  // SEC-PII-01: getCustomerByPhoneNumber() now requires Firebase JWT — full coverage below.
  describe('getCustomerByPhoneNumber()', () => {
    const mobileNumber = '0821234567';

    it('Test case 1: sends GET to /user/{mobileNumber} with Authorization Bearer header', () => {
      service.getCustomerByPhoneNumber(mobileNumber).subscribe();

      const req = httpTestingController.expectOne(`${environment.izingaUrl}/user/${mobileNumber}`);

      expect(req.request.method).toBe('GET');
      expect(req.request.headers.get('Authorization')).toBe('Bearer fake-firebase-token');

      req.flush({ id: 'user-001', mobileNumber });
    });

    it('Test case 2: propagates getFirebaseIdToken() error to the caller without making an HTTP request', (done) => {
      spyOn(firebaseServiceStub, 'getFirebaseIdToken').and.returnValue(throwError(() => new Error('auth/no-user')));

      service.getCustomerByPhoneNumber(mobileNumber).subscribe({
        next: () => fail('expected an error, not a success response'),
        error: (err: Error) => {
          expect(err.message).toBe('auth/no-user');
          done();
        }
      });
    });
  });

  // SEC-PII-01: getCustomerById() now requires Firebase JWT — full coverage below.
  describe('getCustomerById()', () => {
    const customerId = 'user-004';

    it('Test case 1: sends GET to /user/{customerId} with Authorization Bearer header', () => {
      service.getCustomerById(customerId).subscribe();

      const req = httpTestingController.expectOne(`${environment.izingaUrl}/user/${customerId}`);

      expect(req.request.method).toBe('GET');
      expect(req.request.headers.get('Authorization')).toBe('Bearer fake-firebase-token');

      req.flush({ id: customerId, mobileNumber: '0821234567' });
    });

    it('Test case 2: propagates getFirebaseIdToken() error to the caller without making an HTTP request', (done) => {
      spyOn(firebaseServiceStub, 'getFirebaseIdToken').and.returnValue(throwError(() => new Error('auth/no-user')));

      service.getCustomerById(customerId).subscribe({
        next: () => fail('expected an error, not a success response'),
        error: (err: Error) => {
          expect(err.message).toBe('auth/no-user');
          done();
        }
      });
    });
  });
});
