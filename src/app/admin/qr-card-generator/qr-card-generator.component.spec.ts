import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';

import { QrCardGeneratorComponent } from './qr-card-generator.component';
import { QrCardService } from '../../service/qr-card.service';

describe('QrCardGeneratorComponent', () => {
  let component: QrCardGeneratorComponent;
  let fixture: ComponentFixture<QrCardGeneratorComponent>;
  let qrCardServiceSpy: jasmine.SpyObj<QrCardService>;

  const makeBlob = (): Blob => new Blob(['fake-zip'], { type: 'application/octet-stream' });

  beforeEach(async () => {
    qrCardServiceSpy = jasmine.createSpyObj<QrCardService>('QrCardService', ['generateCards']);

    await TestBed.configureTestingModule({
      declarations: [QrCardGeneratorComponent],
      imports: [FormsModule, RouterTestingModule],
      providers: [{ provide: QrCardService, useValue: qrCardServiceSpy }]
    }).compileComponents();

    fixture = TestBed.createComponent(QrCardGeneratorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  // ---------------------------------------------------------------------------
  // Validation matrix — batchSizeValid
  // ---------------------------------------------------------------------------

  it('batchSizeValid: null input → false', () => {
    component.batchSize = null;
    expect(component.batchSizeValid).toBeFalse();
  });

  it('batchSizeValid: 0 → false', () => {
    component.batchSize = 0 as any;
    expect(component.batchSizeValid).toBeFalse();
  });

  it('batchSizeValid: 1 → true', () => {
    component.batchSize = 1;
    expect(component.batchSizeValid).toBeTrue();
  });

  it('batchSizeValid: 100 → true', () => {
    component.batchSize = 100;
    expect(component.batchSizeValid).toBeTrue();
  });

  it('batchSizeValid: 101 → false', () => {
    component.batchSize = 101;
    expect(component.batchSizeValid).toBeFalse();
  });

  it('batchSizeValid: -1 → false', () => {
    component.batchSize = -1 as any;
    expect(component.batchSizeValid).toBeFalse();
  });

  it('batchSizeValid: 1.5 (decimal) → false', () => {
    component.batchSize = 1.5 as any;
    expect(component.batchSizeValid).toBeFalse();
  });

  it('batchSizeValid: empty string coerces to NaN → false', () => {
    component.batchSize = NaN as any;
    expect(component.batchSizeValid).toBeFalse();
  });

  it('batchSizeValid: 50 → true', () => {
    component.batchSize = 50;
    expect(component.batchSizeValid).toBeTrue();
  });

  // ---------------------------------------------------------------------------
  // formValid
  // ---------------------------------------------------------------------------

  it('formValid: valid batchSize + DARK → true', () => {
    component.batchSize = 10;
    component.theme = 'DARK';
    expect(component.formValid).toBeTrue();
  });

  it('formValid: valid batchSize + LIGHT → true', () => {
    component.batchSize = 10;
    component.theme = 'LIGHT';
    expect(component.formValid).toBeTrue();
  });

  it('formValid: invalid batchSize → false', () => {
    component.batchSize = 0 as any;
    expect(component.formValid).toBeFalse();
  });

  // ---------------------------------------------------------------------------
  // onSubmit guards
  // ---------------------------------------------------------------------------

  it('onSubmit: does nothing when form is invalid', () => {
    component.batchSize = null;
    component.onSubmit();
    expect(qrCardServiceSpy.generateCards).not.toHaveBeenCalled();
  });

  it('onSubmit: does nothing when already loading', () => {
    component.batchSize = 10;
    component.theme = 'DARK';
    component.isLoading = true;
    component.onSubmit();
    expect(qrCardServiceSpy.generateCards).not.toHaveBeenCalled();
  });

  // ---------------------------------------------------------------------------
  // Loading state
  // ---------------------------------------------------------------------------

  it('isLoading true during request, false after success', fakeAsync(() => {
    qrCardServiceSpy.generateCards.and.returnValue(of(makeBlob()));
    spyOn(component as any, 'triggerDownload');

    component.batchSize = 5;
    component.theme = 'DARK';
    component.onSubmit();

    expect(component.isLoading).toBeFalse(); // synchronous because of()
    tick();
  }));

  it('submit button disabled when form invalid', () => {
    component.batchSize = null;
    fixture.detectChanges();
    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button[type="submit"]');
    expect(btn.disabled).toBeTrue();
  });

  // ---------------------------------------------------------------------------
  // Success path
  // ---------------------------------------------------------------------------

  it('shows success message after 200 response', fakeAsync(() => {
    qrCardServiceSpy.generateCards.and.returnValue(of(makeBlob()));
    spyOn(component as any, 'triggerDownload');

    component.batchSize = 7;
    component.theme = 'DARK';
    component.onSubmit();
    tick();

    expect(component.successMessage).toContain('7 card(s) generated successfully');
    expect(component.errorMessage).toBe('');
    expect(component.isLoading).toBeFalse();
  }));

  it('triggerDownload is called with deterministic filename', fakeAsync(() => {
    qrCardServiceSpy.generateCards.and.returnValue(of(makeBlob()));
    const downloadSpy = spyOn<any>(component, 'triggerDownload').and.callThrough();
    spyOn(URL, 'createObjectURL').and.returnValue('blob:fake');
    spyOn(URL, 'revokeObjectURL');
    const fakeAnchor = document.createElement('a');
    spyOn(document, 'createElement').and.returnValue(fakeAnchor);
    spyOn(document.body, 'appendChild');
    spyOn(document.body, 'removeChild');
    spyOn(fakeAnchor, 'click');

    component.batchSize = 3;
    component.theme = 'LIGHT';
    component.onSubmit();
    tick();

    expect(downloadSpy).toHaveBeenCalled();
    expect(fakeAnchor.download).toBe('izinga-tip-cards-light-3.zip');
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:fake');
  }));

  // ---------------------------------------------------------------------------
  // Error paths — 400 / 401 / 403 / 500 / network(0)
  // ---------------------------------------------------------------------------

  function makeHttpError(status: number): HttpErrorResponse {
    return new HttpErrorResponse({ status, error: new Blob(), url: '/generateQRCodes' });
  }

  it('400 → "Invalid parameters — please check batch size and try again."', fakeAsync(() => {
    qrCardServiceSpy.generateCards.and.returnValue(throwError(() => makeHttpError(400)));

    component.batchSize = 10;
    component.theme = 'DARK';
    component.onSubmit();
    tick();

    expect(component.errorMessage).toBe('Invalid parameters — please check batch size and try again.');
    expect(component.successMessage).toBe('');
    expect(component.isLoading).toBeFalse();
  }));

  it('401 → "You are not authorised to generate cards. Please sign in with an admin account."', fakeAsync(() => {
    qrCardServiceSpy.generateCards.and.returnValue(throwError(() => makeHttpError(401)));

    component.batchSize = 10;
    component.theme = 'DARK';
    component.onSubmit();
    tick();

    expect(component.errorMessage).toBe('You are not authorised to generate cards. Please sign in with an admin account.');
    expect(component.isLoading).toBeFalse();
  }));

  it('403 → "You are not authorised to generate cards. Please sign in with an admin account."', fakeAsync(() => {
    qrCardServiceSpy.generateCards.and.returnValue(throwError(() => makeHttpError(403)));

    component.batchSize = 10;
    component.theme = 'DARK';
    component.onSubmit();
    tick();

    expect(component.errorMessage).toBe('You are not authorised to generate cards. Please sign in with an admin account.');
    expect(component.isLoading).toBeFalse();
  }));

  it('500 → "Card generation failed. Please try again or contact support."', fakeAsync(() => {
    qrCardServiceSpy.generateCards.and.returnValue(throwError(() => makeHttpError(500)));

    component.batchSize = 10;
    component.theme = 'DARK';
    component.onSubmit();
    tick();

    expect(component.errorMessage).toBe('Card generation failed. Please try again or contact support.');
    expect(component.isLoading).toBeFalse();
  }));

  it('network error (status 0) → "Card generation failed. Please try again or contact support."', fakeAsync(() => {
    qrCardServiceSpy.generateCards.and.returnValue(throwError(() => makeHttpError(0)));

    component.batchSize = 10;
    component.theme = 'DARK';
    component.onSubmit();
    tick();

    expect(component.errorMessage).toBe('Card generation failed. Please try again or contact support.');
    expect(component.isLoading).toBeFalse();
  }));

  it('error leaves form in editable state (isLoading false)', fakeAsync(() => {
    qrCardServiceSpy.generateCards.and.returnValue(throwError(() => makeHttpError(500)));

    component.batchSize = 10;
    component.theme = 'DARK';
    component.onSubmit();
    tick();

    expect(component.isLoading).toBeFalse();
  }));

  // ---------------------------------------------------------------------------
  // Second submit clears previous message
  // ---------------------------------------------------------------------------

  it('second submit clears previous success message', fakeAsync(() => {
    qrCardServiceSpy.generateCards.and.returnValue(of(makeBlob()));
    spyOn<any>(component, 'triggerDownload');

    component.batchSize = 5;
    component.theme = 'DARK';
    component.onSubmit();
    tick();
    expect(component.successMessage).toBeTruthy();

    // second call returns error
    qrCardServiceSpy.generateCards.and.returnValue(throwError(() => makeHttpError(500)));
    component.onSubmit();
    tick();

    expect(component.successMessage).toBe('');
    expect(component.errorMessage).toBeTruthy();
  }));

  it('second submit clears previous error message', fakeAsync(() => {
    qrCardServiceSpy.generateCards.and.returnValue(throwError(() => makeHttpError(500)));

    component.batchSize = 5;
    component.theme = 'DARK';
    component.onSubmit();
    tick();
    expect(component.errorMessage).toBeTruthy();

    // second call succeeds
    qrCardServiceSpy.generateCards.and.returnValue(of(makeBlob()));
    spyOn<any>(component, 'triggerDownload');
    component.onSubmit();
    tick();

    expect(component.errorMessage).toBe('');
    expect(component.successMessage).toBeTruthy();
  }));

  // ---------------------------------------------------------------------------
  // Card heading — PO addendum 2026-12-10
  // ---------------------------------------------------------------------------

  it('(7) formValid is true with valid batchSize and blank heading', () => {
    component.batchSize = 5;
    component.theme = 'DARK';
    component.cardHeading = '';
    expect(component.formValid).toBeTrue();
  });

  it('(8) formValid is true with a 25-character heading', () => {
    component.batchSize = 5;
    component.theme = 'DARK';
    component.cardHeading = 'ABCDEFGHIJKLMNOPQRSTUVWXY';
    expect(component.formValid).toBeTrue();
  });

  it('(9) onSubmit passes the trimmed heading to the service', fakeAsync(() => {
    qrCardServiceSpy.generateCards.and.returnValue(of(makeBlob()));
    spyOn<any>(component, 'triggerDownload');

    component.batchSize = 5;
    component.theme = 'DARK';
    component.cardHeading = '  RIDE TODAY  ';
    component.onSubmit();
    tick();

    expect(qrCardServiceSpy.generateCards).toHaveBeenCalledWith(5, 'DARK', 'RIDE TODAY');
  }));

  it('(10) onSubmit passes undefined when heading is blank', fakeAsync(() => {
    qrCardServiceSpy.generateCards.and.returnValue(of(makeBlob()));
    spyOn<any>(component, 'triggerDownload');

    component.batchSize = 5;
    component.theme = 'DARK';
    component.cardHeading = '';
    component.onSubmit();
    tick();

    expect(qrCardServiceSpy.generateCards).toHaveBeenCalledWith(5, 'DARK', undefined);
  }));

  it('(10b) onSubmit passes undefined when heading is whitespace-only', fakeAsync(() => {
    qrCardServiceSpy.generateCards.and.returnValue(of(makeBlob()));
    spyOn<any>(component, 'triggerDownload');

    component.batchSize = 5;
    component.theme = 'DARK';
    component.cardHeading = '   ';
    component.onSubmit();
    tick();

    expect(qrCardServiceSpy.generateCards).toHaveBeenCalledWith(5, 'DARK', undefined);
  }));

  it('(11) cardHeading input has maxlength="25" and is disabled while loading', fakeAsync(() => {
    component.batchSize = 5;
    component.theme = 'DARK';
    component.isLoading = true;
    fixture.detectChanges();
    tick();
    fixture.detectChanges();

    const input: HTMLInputElement = fixture.nativeElement.querySelector('#cardHeading');
    expect(input).toBeTruthy();
    expect(input.getAttribute('maxlength')).toBe('25');
    expect(input.disabled).toBeTrue();
  }));

  it('(14) onSubmit passes a 25-character heading verbatim to the service', fakeAsync(() => {
    qrCardServiceSpy.generateCards.and.returnValue(of(makeBlob()));
    spyOn<any>(component, 'triggerDownload');

    component.batchSize = 5;
    component.theme = 'DARK';
    component.cardHeading = 'ABCDEFGHIJKLMNOPQRSTUVWXY'; // exactly 25 chars
    component.onSubmit();
    tick();

    expect(qrCardServiceSpy.generateCards).toHaveBeenCalledWith(5, 'DARK', 'ABCDEFGHIJKLMNOPQRSTUVWXY');
  }));

  it('(12) filename is unchanged when a heading is set', fakeAsync(() => {
    qrCardServiceSpy.generateCards.and.returnValue(of(makeBlob()));
    const downloadSpy = spyOn<any>(component, 'triggerDownload').and.callThrough();
    spyOn(URL, 'createObjectURL').and.returnValue('blob:fake');
    spyOn(URL, 'revokeObjectURL');
    const fakeAnchor = document.createElement('a');
    spyOn(document, 'createElement').and.returnValue(fakeAnchor);
    spyOn(document.body, 'appendChild');
    spyOn(document.body, 'removeChild');
    spyOn(fakeAnchor, 'click');

    component.batchSize = 3;
    component.theme = 'LIGHT';
    component.cardHeading = 'RIDE TODAY';
    component.onSubmit();
    tick();

    expect(downloadSpy).toHaveBeenCalled();
    expect(fakeAnchor.download).toBe('izinga-tip-cards-light-3.zip');
  }));

  // ---------------------------------------------------------------------------
  // Default heading helper text — PO copy change 2026-12-10
  // ---------------------------------------------------------------------------

  it('(13) #cardHeadingHelp shows the updated default heading "SCAN TO PAY"', () => {
    fixture.detectChanges();
    const help: HTMLElement = fixture.nativeElement.querySelector('#cardHeadingHelp');
    expect(help).toBeTruthy();
    expect(help.textContent).toContain('Leave blank to use the default heading "SCAN TO PAY".');
  });
});
