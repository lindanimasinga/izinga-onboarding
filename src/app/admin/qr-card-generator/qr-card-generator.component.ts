/**
 * QrCardGeneratorComponent
 *
 * Route: /admin/cards
 * Guard: AdminRoleGuard (ADMIN role only)
 *
 * Allows iZinga admins to generate a batch of QR tip card images as a zip
 * download. Calls GET /generateQRCodes via QrCardService.
 *
 * Form inputs:
 *   - batchSize: integer 1–100 (required)
 *   - theme: DARK | LIGHT (required, default DARK)
 *
 * Error messages follow the brief exactly:
 *   - 400: "Invalid parameters — please check batch size and try again."
 *   - 401 | 403: "You are not authorised to generate cards. Please sign in with an admin account."
 *   - 500 / network / other: "Card generation failed. Please try again or contact support."
 */

import { Component } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { QrCardService, QrCardTheme } from '../../service/qr-card.service';

@Component({
  selector: 'app-qr-card-generator',
  templateUrl: './qr-card-generator.component.html',
  styleUrls: ['./qr-card-generator.component.css']
})
export class QrCardGeneratorComponent {

  batchSize: number | null = null;
  theme: QrCardTheme = 'DARK';
  cardHeading: string = '';

  isLoading = false;
  successMessage = '';
  errorMessage = '';

  constructor(private qrCardService: QrCardService) {}

  // ---------------------------------------------------------------------------
  // Validation helpers
  // ---------------------------------------------------------------------------

  get batchSizeValid(): boolean {
    if (this.batchSize === null || this.batchSize === undefined) { return false; }
    const v = Number(this.batchSize);
    return Number.isInteger(v) && v >= 1 && v <= 100;
  }

  get formValid(): boolean {
    return this.batchSizeValid && (this.theme === 'DARK' || this.theme === 'LIGHT');
  }

  // ---------------------------------------------------------------------------
  // Submit
  // ---------------------------------------------------------------------------

  onSubmit(): void {
    if (!this.formValid || this.isLoading) { return; }

    this.isLoading = true;
    this.successMessage = '';
    this.errorMessage = '';

    const batchSize = Number(this.batchSize);
    const theme = this.theme;
    const trimmedHeading = this.cardHeading.trim();

    this.qrCardService.generateCards(batchSize, theme, trimmedHeading || undefined).subscribe({
      next: (blob: Blob) => {
        this.isLoading = false;
        this.triggerDownload(blob, batchSize, theme);
        this.successMessage = `${batchSize} card(s) generated successfully. Your download has started.`;
      },
      error: (err: HttpErrorResponse | Error) => {
        this.isLoading = false;
        const status = (err as HttpErrorResponse)?.status ?? 0;
        if (status === 400) {
          this.errorMessage = 'Invalid parameters — please check batch size and try again.';
        } else if (status === 401 || status === 403) {
          this.errorMessage = 'You are not authorised to generate cards. Please sign in with an admin account.';
        } else {
          this.errorMessage = 'Card generation failed. Please try again or contact support.';
        }
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Download helper — object URL is revoked immediately after click
  // ---------------------------------------------------------------------------

  private triggerDownload(blob: Blob, batchSize: number, theme: QrCardTheme): void {
    const filename = `izinga-tip-cards-${theme.toLowerCase()}-${batchSize}.zip`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
}
