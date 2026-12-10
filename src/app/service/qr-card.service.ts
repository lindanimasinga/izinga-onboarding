/**
 * QrCardService
 *
 * Calls GET /generateQRCodes?batchSize=<int>&theme=<DARK|LIGHT> and returns
 * the response body as a Blob (application/octet-stream zip).
 *
 * Authentication follows the same pattern as ReconPayoutService: a Firebase
 * ID token is obtained from FirebaseService.getFirebaseIdToken() and attached
 * as an Authorization: Bearer header on every request.
 *
 * The token is NEVER logged. With responseType: 'blob', error bodies also
 * arrive as Blobs — callers MUST branch on HttpErrorResponse.status, not on
 * the body content.
 *
 * heading is now supported (PO addendum 2026-12-10); izingaLogo stays out.
 */

import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { environment } from 'src/environments/environment';
import { FirebaseService } from './firebase.service';

export type QrCardTheme = 'DARK' | 'LIGHT';

@Injectable({
  providedIn: 'root'
})
export class QrCardService {

  private get baseUrl(): string {
    return environment.izingaUrl;
  }

  constructor(
    private http: HttpClient,
    private firebaseService: FirebaseService
  ) {}

  // ---------------------------------------------------------------------------
  // Internal helpers
  // ---------------------------------------------------------------------------

  private authHeaders(): Observable<HttpHeaders> {
    return this.firebaseService.getFirebaseIdToken().pipe(
      switchMap(token => {
        const headers = new HttpHeaders({
          'app-version': environment.appVersion,
          'Authorization': `Bearer ${token}`
        });
        return [headers];
      })
    );
  }

  // ---------------------------------------------------------------------------
  // GET /generateQRCodes?batchSize=<int>&theme=<DARK|LIGHT>
  //
  // Returns a Blob (zip) containing the generated QR tip card images.
  // Backend contract (target, feature/qr-card-theme):
  //   - ADMIN-only: 401 without a valid JWT, 403 for non-admin
  //   - batchSize: 1–100, else 400
  //   - theme: DARK | LIGHT (optional, omitted = DARK); anything else = 400
  // ---------------------------------------------------------------------------

  generateCards(batchSize: number, theme: QrCardTheme, heading?: string): Observable<Blob> {
    // Trim and cap to 16 characters (defence-in-depth; template maxlength also enforces this)
    const trimmedHeading = (heading ?? '').trim().slice(0, 16);

    return this.authHeaders().pipe(
      switchMap(headers => {
        const params: Record<string, string> = {
          batchSize: String(batchSize),
          theme
        };
        if (trimmedHeading.length > 0) {
          params['heading'] = trimmedHeading;
        }
        return this.http.get(`${this.baseUrl}/generateQRCodes`, {
          headers,
          responseType: 'blob',
          params
        });
      }),
      catchError(err => throwError(() => err))
    );
  }
}
