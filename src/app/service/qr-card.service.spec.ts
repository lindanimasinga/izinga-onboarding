import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';

import { QrCardService } from './qr-card.service';
import { FirebaseService } from './firebase.service';
import { environment } from 'src/environments/environment';

describe('QrCardService', () => {
  let service: QrCardService;
  let httpMock: HttpTestingController;
  let firebaseServiceSpy: jasmine.SpyObj<FirebaseService>;

  const TEST_TOKEN = 'test-firebase-token';

  beforeEach(() => {
    firebaseServiceSpy = jasmine.createSpyObj<FirebaseService>('FirebaseService', ['getFirebaseIdToken']);
    firebaseServiceSpy.getFirebaseIdToken.and.returnValue(of(TEST_TOKEN));

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        QrCardService,
        { provide: FirebaseService, useValue: firebaseServiceSpy }
      ]
    });

    service = TestBed.inject(QrCardService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  // ---------------------------------------------------------------------------
  // generateCards — URL and query params
  // ---------------------------------------------------------------------------

  it('calls the correct URL with batchSize and theme params', () => {
    service.generateCards(10, 'DARK').subscribe();

    const req = httpMock.expectOne(r =>
      r.url === `${environment.izingaUrl}/generateQRCodes` &&
      r.params.get('batchSize') === '10' &&
      r.params.get('theme') === 'DARK'
    );
    expect(req.request.method).toBe('GET');
    req.flush(new Blob());
  });

  it('passes batchSize=1 and theme=LIGHT correctly', () => {
    service.generateCards(1, 'LIGHT').subscribe();

    const req = httpMock.expectOne(r =>
      r.params.get('batchSize') === '1' && r.params.get('theme') === 'LIGHT'
    );
    req.flush(new Blob());
  });

  it('passes batchSize=100 and theme=DARK correctly', () => {
    service.generateCards(100, 'DARK').subscribe();

    const req = httpMock.expectOne(r =>
      r.params.get('batchSize') === '100' && r.params.get('theme') === 'DARK'
    );
    req.flush(new Blob());
  });

  // ---------------------------------------------------------------------------
  // Authorization header
  // ---------------------------------------------------------------------------

  it('sets Authorization: Bearer <token> header', () => {
    service.generateCards(5, 'DARK').subscribe();

    const req = httpMock.expectOne(r => r.url.includes('generateQRCodes'));
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${TEST_TOKEN}`);
    req.flush(new Blob());
  });

  it('does NOT log the token (token is not in observable chain output)', (done) => {
    const consoleSpy = spyOn(console, 'log');
    service.generateCards(5, 'DARK').subscribe({
      next: () => {
        expect(consoleSpy).not.toHaveBeenCalledWith(jasmine.stringContaining(TEST_TOKEN));
        done();
      }
    });
    const req = httpMock.expectOne(r => r.url.includes('generateQRCodes'));
    req.flush(new Blob());
  });

  // ---------------------------------------------------------------------------
  // responseType: 'blob'
  // ---------------------------------------------------------------------------

  it('uses responseType blob', () => {
    service.generateCards(5, 'DARK').subscribe();

    const req = httpMock.expectOne(r => r.url.includes('generateQRCodes'));
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob());
  });

  it('emits a Blob on success', (done) => {
    const fakeBlob = new Blob(['zip-data'], { type: 'application/octet-stream' });

    service.generateCards(5, 'DARK').subscribe({
      next: (result) => {
        expect(result).toBeInstanceOf(Blob);
        done();
      }
    });

    const req = httpMock.expectOne(r => r.url.includes('generateQRCodes'));
    req.flush(fakeBlob);
  });

  // ---------------------------------------------------------------------------
  // Token error propagation — session expired
  // ---------------------------------------------------------------------------

  it('propagates token error without making an HTTP request', (done) => {
    const tokenError = new Error('session expired');
    firebaseServiceSpy.getFirebaseIdToken.and.returnValue(throwError(() => tokenError));

    service.generateCards(5, 'DARK').subscribe({
      error: (err) => {
        expect(err).toBe(tokenError);
        httpMock.expectNone(r => r.url.includes('generateQRCodes'));
        done();
      }
    });
  });

  // ---------------------------------------------------------------------------
  // HTTP error propagation
  // ---------------------------------------------------------------------------

  it('propagates HTTP 400 error to subscriber', (done) => {
    service.generateCards(5, 'DARK').subscribe({
      error: (err) => {
        expect(err.status).toBe(400);
        done();
      }
    });

    const req = httpMock.expectOne(r => r.url.includes('generateQRCodes'));
    req.flush(new Blob(), { status: 400, statusText: 'Bad Request' });
  });

  it('propagates HTTP 401 error to subscriber', (done) => {
    service.generateCards(5, 'DARK').subscribe({
      error: (err) => {
        expect(err.status).toBe(401);
        done();
      }
    });

    const req = httpMock.expectOne(r => r.url.includes('generateQRCodes'));
    req.flush(new Blob(), { status: 401, statusText: 'Unauthorized' });
  });

  it('propagates HTTP 403 error to subscriber', (done) => {
    service.generateCards(5, 'DARK').subscribe({
      error: (err) => {
        expect(err.status).toBe(403);
        done();
      }
    });

    const req = httpMock.expectOne(r => r.url.includes('generateQRCodes'));
    req.flush(new Blob(), { status: 403, statusText: 'Forbidden' });
  });

  it('propagates HTTP 500 error to subscriber', (done) => {
    service.generateCards(5, 'DARK').subscribe({
      error: (err) => {
        expect(err.status).toBe(500);
        done();
      }
    });

    const req = httpMock.expectOne(r => r.url.includes('generateQRCodes'));
    req.flush(new Blob(), { status: 500, statusText: 'Internal Server Error' });
  });

  // ---------------------------------------------------------------------------
  // heading parameter — PO addendum 2026-12-10
  // ---------------------------------------------------------------------------

  it('(1) heading "RIDE TODAY" is included in params', () => {
    service.generateCards(5, 'DARK', 'RIDE TODAY').subscribe();

    const req = httpMock.expectOne(r =>
      r.url.includes('generateQRCodes') &&
      r.params.get('heading') === 'RIDE TODAY'
    );
    expect(req.request.method).toBe('GET');
    req.flush(new Blob());
  });

  it('(2) empty string heading → no heading key in params', () => {
    service.generateCards(5, 'DARK', '').subscribe();

    const req = httpMock.expectOne(r => r.url.includes('generateQRCodes'));
    expect(req.request.params.has('heading')).toBeFalse();
    req.flush(new Blob());
  });

  it('(3) whitespace-only heading → no heading key in params', () => {
    service.generateCards(5, 'DARK', '   ').subscribe();

    const req = httpMock.expectOne(r => r.url.includes('generateQRCodes'));
    expect(req.request.params.has('heading')).toBeFalse();
    req.flush(new Blob());
  });

  it('(4) undefined heading → no heading key in params', () => {
    service.generateCards(5, 'DARK', undefined).subscribe();

    const req = httpMock.expectOne(r => r.url.includes('generateQRCodes'));
    expect(req.request.params.has('heading')).toBeFalse();
    req.flush(new Blob());
  });

  it('(5) surrounding whitespace is trimmed before sending', () => {
    service.generateCards(5, 'DARK', '  HELLO  ').subscribe();

    const req = httpMock.expectOne(r =>
      r.url.includes('generateQRCodes') &&
      r.params.get('heading') === 'HELLO'
    );
    req.flush(new Blob());
  });

  it('(6) heading longer than 25 chars is sliced to 25', () => {
    service.generateCards(5, 'DARK', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ1').subscribe();

    const req = httpMock.expectOne(r =>
      r.url.includes('generateQRCodes') &&
      r.params.get('heading') === 'ABCDEFGHIJKLMNOPQRSTUVWXY'
    );
    req.flush(new Blob());
  });
});
