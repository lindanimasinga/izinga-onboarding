import { Component, ElementRef, HostListener, ViewChild, AfterViewInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { IzingaOrderManagementService } from '../service/izinga-order-management.service';
import { UserProfile } from '../model/userProfile';
import { catchError, of, throwError } from 'rxjs';
import { environment } from 'src/environments/environment';
import type { jsPDFOptions } from 'jspdf';
import { StoreProfile } from '../model/storeProfile';
import { StorageService } from '../service/storage-service.service';

export type CardTheme = 'dark' | 'light';

/** Natural artboard dimensions (px) the card is designed at. */
const CARD_NATURAL_WIDTH = 432;
const CARD_NATURAL_HEIGHT = 685;

@Component({
  selector: 'app-user-info',
  templateUrl: './user-info.component.html',
  styleUrls: ['./user-info.component.css']
})
export class UserInfoComponent implements AfterViewInit {

  userProfile?: UserProfile
  mobileNumber?: string

  /** The #exportPdf element is the card artboard; kept at natural 432×685 px. */
  @ViewChild('exportPdf', { static: false })
  exportPdf?: ElementRef<HTMLElement>;

  isStoreAdmin?: boolean

  /** Currently selected card design. 'dark' = D1, 'light' = D5. Defaults to Dark on every load. */
  cardTheme: CardTheme = 'dark';

  /** Scale factor applied to the card container so it never overflows on small screens. */
  cardScale = 1;

  /** Height (px) reserved in the layout for the scaled card. */
  get cardContainerHeight(): number {
    return Math.round(CARD_NATURAL_HEIGHT * this.cardScale);
  }

  nfcStatus: string = 'ready'  // ready, writing, reading, success, error
  nfcMessage: string = ''
  private nfcReader?: any  // Store NFC reader instance

  constructor(private izingaOrderManager: IzingaOrderManagementService,
    private router: Router,
    private route: ActivatedRoute,
    private storageService: StorageService) {
  }

  ngOnInit() {
    var userObservable = this.storageService.userProfile != null
      ? of(this.storageService.userProfile!)
      : this.izingaOrderManager.getCustomerByPhoneNumber(this.storageService.phoneNumber!)

    userObservable.subscribe(user => {
      this.userProfile = user
      this.isStoreAdmin = user?.role == StoreProfile.RoleEnum.STOREADMIN
    })

    this.requestNFCPermission();
  }

  ngAfterViewInit() {
    this.updateCardScale();
  }

  @HostListener('window:resize')
  onResize() {
    this.updateCardScale();
  }

  /** Recomputes the CSS scale so the card fits within the available viewport width. */
  private updateCardScale(): void {
    // 32px = 2 × 16px side-padding allowance; never exceed natural width.
    const available = Math.min(window.innerWidth - 32, CARD_NATURAL_WIDTH);
    this.cardScale = available / CARD_NATURAL_WIDTH;
  }

  /**
   * Card heading for the current user role, uppercase.
   * Store admins: 'SCAN TO PAY'. All other roles (drivers/messengers): 'TAP TO PAY'.
   */
  get cardHeading(): string {
    return this.isStoreAdmin ? 'SCAN TO PAY' : 'TAP TO PAY';
  }

  /** Logo asset path for the current card theme. */
  get cardLogoSrc(): string {
    return this.cardTheme === 'dark'
      ? '../../assets/images/izinga-logo-white.png'
      : '../../assets/images/izinga-logo.png';
  }

  findCustomer() {
    this.izingaOrderManager.getCustomerByPhoneNumber(this.mobileNumber!)
    .pipe(
      catchError(error => {
        if (error.status === 404) {
          console.log("Not found user")
          return of(this.userProfile)
        } else {
          return throwError(error);
        }
      }),
    )
    .subscribe(user => {
      this.userProfile = user
      this.isStoreAdmin = user?.role == StoreProfile.RoleEnum.STOREADMIN
    })
  }

  get appleWalletUrl(): String {
    var deviceType = this.isAndroid() ? "ANDROID" : "APPLE";
    return `${environment.izingaUrl}/walletpass/${this.userProfile!.id}/${deviceType}`
  }

  isAndroid(): boolean {
    return /Android/i.test(navigator.userAgent);
  }

  isIOS(): boolean {
    return /iPhone|iPad|iPod/i.test(navigator.userAgent);
  }

  /**
   * Downloads the currently visible card design (D1 or D5) as a PDF.
   *
   * Approach:
   *  1. Wait for document.fonts.ready so Catamaran ExtraBold is active before capture.
   *  2. Temporarily remove the CSS scale transform so html2canvas captures the card at
   *     its natural 432 × 685 px artboard dimensions.
   *  3. Render with html2canvas at 2× scale (864 × 1370 px canvas) for crisp output.
   *  4. Place the canvas image into a jsPDF page sized to ISO ID-1 portrait (54 × 85.6 mm).
   *  5. Restore the visual scale transform.
   */
  async downloadPdf() {
    if (!this.exportPdf?.nativeElement) {
      console.error('Card element not found for PDF capture');
      return;
    }

    const card = this.exportPdf.nativeElement;

    // Wait for all fonts to load so Catamaran ExtraBold renders in the PDF.
    await this.waitForFonts();

    // Temporarily remove visual scale transform so html2canvas works at artboard size.
    const prevTransform = card.style.transform;
    card.style.transform = 'none';

    try {
      const canvas = await this.captureCardCanvas(card);
      await this.buildAndSavePdf(canvas, `iZinga_Card_${this.userProfile?.name}_${this.userProfile?.mobileNumber}.pdf`);
    } finally {
      // Always restore the visual scale, even if capture fails.
      card.style.transform = prevTransform;
    }
  }

  /**
   * Wraps html2canvas to allow easy mocking in unit tests.
   * Captures the card at 2× scale for crisp PDF output.
   * html2canvas is loaded via dynamic import so it is code-split from the
   * initial bundle and does not trigger the production budget error.
   */
  protected async captureCardCanvas(card: HTMLElement): Promise<HTMLCanvasElement> {
    const html2canvas = (await import('html2canvas')).default;
    return html2canvas(card, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: null,
      width: CARD_NATURAL_WIDTH,
      height: CARD_NATURAL_HEIGHT
    });
  }

  /**
   * Wraps document.fonts.ready to allow easy mocking in unit tests.
   * Resolves when all @font-face fonts are loaded and ready to use.
   */
  protected waitForFonts(): Promise<FontFaceSet> {
    return document.fonts.ready;
  }

  /**
   * Creates a jsPDF document sized to ISO ID-1 portrait (54 × 85.6 mm),
   * places the canvas image, and saves the file.
   * Extracted as a protected method so unit tests can spy on it without
   * needing to intercept jsPDF's minified prototype methods.
   * jsPDF is loaded via dynamic import so it is code-split from the
   * initial bundle and does not trigger the production budget error.
   */
  protected async buildAndSavePdf(canvas: HTMLCanvasElement, filename: string): Promise<void> {
    const { default: jsPDF } = await import('jspdf');
    const pdfOptions: jsPDFOptions = {
      orientation: 'portrait',
      unit: 'mm',
      format: [54, 85.6]
    };
    const pdf = new jsPDF(pdfOptions);
    const imgData = canvas.toDataURL('image/png');
    pdf.addImage(imgData, 'PNG', 0, 0, 54, 85.6);
    pdf.save(filename);
  }

  copyTipLink() {
    const tipLink = `https://tips.izinga.co.za/tip?messengerId=${this.userProfile?.id}`;

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(tipLink).then(() => {
        console.log('Tip link copied to clipboard');
        alert('Tip link copied to clipboard!');
      }).catch(err => {
        console.error('Failed to copy tip link: ', err);
        this.fallbackCopyTextToClipboard(tipLink);
      });
    } else {
      this.fallbackCopyTextToClipboard(tipLink);
    }
  }

  private fallbackCopyTextToClipboard(text: string) {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.top = "0";
    textArea.style.left = "0";
    textArea.style.position = "fixed";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
      const successful = document.execCommand('copy');
      if (successful) {
        console.log('Tip link copied to clipboard (fallback)');
        alert('Tip link copied to clipboard!');
      } else {
        console.error('Failed to copy tip link (fallback)');
        alert('Failed to copy tip link. Please copy manually.');
      }
    } catch (err) {
      console.error('Failed to copy tip link (fallback): ', err);
      alert('Failed to copy tip link. Please copy manually.');
    }
    document.body.removeChild(textArea);
  }

  shareTip() {
    const tipLink = `https://tips.izinga.co.za/tip?messengerId=${this.userProfile?.id}`;
    const shareData = {
      title: this.isStoreAdmin ? 'Scan To Pay' : 'Tap to Pay',
      text: this.isStoreAdmin
        ? 'Scan this QR code to pay'
        : `Tap to pay ${this.userProfile?.name}`,
      url: tipLink
    };

    if (navigator.share && this.isWebShareAvailable) {
      navigator.share(shareData)
        .then(() => console.log('Tip shared successfully'))
        .catch((error) => {
          console.error('Error sharing tip:', error);
          this.copyTipLink();
        });
    } else {
      this.copyTipLink();
    }
  }

  get isWebShareAvailable(): boolean {
    return typeof navigator !== 'undefined' && 'share' in navigator;
  }

  get isNFCAvailable(): boolean {
    return typeof navigator !== 'undefined' && 'nfc' in navigator;
  }

  async requestNFCPermission() {
    if (!this.isNFCAvailable) {
      console.log('NFC is not supported on this device');
      return;
    }

    try {
      if ('permissions' in navigator) {
        const nfcPermission = await (navigator as any).permissions.query({ name: 'nfc' });
        console.log('NFC permission state:', nfcPermission.state);
        nfcPermission.addEventListener('change', () => {
          console.log('NFC permission state changed to:', nfcPermission.state);
        });
      } else {
        console.log('Permissions API not available, NFC permission will be requested when needed');
      }
    } catch (error) {
      console.log('Error checking NFC permission:', error);
    }
  }

  async shareViaNFC() {
    if (!this.isNFCAvailable) {
      this.nfcStatus = 'error';
      this.nfcMessage = 'NFC is not supported on this device';
      return;
    }

    const tipLink = `https://tips.izinga.co.za/tip?messengerId=${this.userProfile?.id}`;

    try {
      this.nfcStatus = 'writing';
      this.nfcMessage = 'Preparing to write NFC tag...';

      const nfcPermission = await (navigator as any).permissions.query({ name: 'nfc' });

      if (nfcPermission.state === 'denied') {
        this.nfcStatus = 'error';
        this.nfcMessage = 'NFC permission is denied. Please enable NFC in your browser settings.';
        return;
      }

      const ndefMessage = {
        records: [{
          recordType: "url",
          data: tipLink
        }]
      };

      this.nfcMessage = 'Hold your device near an NFC tag to write...';

      const nfcWriter = new (window as any).NDEFWriter();
      await nfcWriter.write(ndefMessage);

      this.nfcStatus = 'success';
      this.nfcMessage = 'NFC tag written successfully! Your tip link is now stored on the tag.';

      setTimeout(() => {
        this.nfcStatus = 'ready';
        this.nfcMessage = '';
      }, 3000);

    } catch (error: any) {
      console.error('NFC write failed:', error);
      this.nfcStatus = 'error';

      if (error.name === 'NotAllowedError') {
        this.nfcMessage = 'NFC access was denied. Please grant NFC permission and try again.';
      } else if (error.name === 'NetworkError') {
        this.nfcMessage = 'NFC is not enabled. Please enable NFC on your device.';
      } else if (error.name === 'InvalidStateError') {
        this.nfcMessage = 'NFC is busy. Please try again in a moment.';
      } else {
        this.nfcMessage = 'Failed to write NFC tag. Make sure NFC is enabled and a writable tag is nearby.';
      }

      setTimeout(() => {
        this.nfcStatus = 'ready';
        this.nfcMessage = '';
      }, 3000);
    }
  }

  async readNFCTag() {
    if (!this.isNFCAvailable) {
      this.nfcStatus = 'error';
      this.nfcMessage = 'NFC is not supported on this device';
      return;
    }

    try {
      this.nfcStatus = 'reading';
      this.nfcMessage = 'Starting NFC scanner...';

      const ndefReader = new (window as any).NDEFReader();
      await ndefReader.scan();

      this.nfcMessage = 'Ready to scan! Hold your device near an NFC tag.';

      ndefReader.addEventListener('reading', ({ message, serialNumber }: any) => {
        console.log(`NFC tag read, serial number: ${serialNumber}`);
        this.nfcMessage = 'Reading NFC tag data...';

        let foundTipLink = false;

        for (const record of message.records) {
          const decoder = new TextDecoder();
          const text = decoder.decode(record.data);
          console.log('NFC record type:', record.recordType);
          console.log('NFC record data:', text);

          if (record.recordType === 'url' || text.includes('tips.izinga.co.za')) {
            console.log('Tip link found:', text);
            this.nfcStatus = 'success';
            this.nfcMessage = 'Tip link found! Opening payment page...';
            window.open(text, '_blank');
            foundTipLink = true;

            setTimeout(() => {
              this.nfcStatus = 'ready';
              this.nfcMessage = '';
            }, 2000);

            return;
          }
        }

        if (!foundTipLink) {
          this.nfcStatus = 'error';
          this.nfcMessage = 'No tip link found on this NFC tag. Try scanning a different tag.';

          setTimeout(() => {
            this.nfcStatus = 'ready';
            this.nfcMessage = '';
          }, 3000);
        }
      });

      ndefReader.addEventListener('readingerror', () => {
        this.nfcStatus = 'error';
        this.nfcMessage = 'Error reading NFC tag. Please try again.';

        setTimeout(() => {
          this.nfcStatus = 'ready';
          this.nfcMessage = '';
        }, 3000);
      });

    } catch (error: any) {
      console.error('NFC read failed:', error);
      this.nfcStatus = 'error';
      this.nfcMessage = 'Failed to start NFC reader. Make sure NFC is enabled.';

      setTimeout(() => {
        this.nfcStatus = 'ready';
        this.nfcMessage = '';
      }, 3000);
    }
  }

  async writeUserDataToNFC() {
    if (!this.isNFCAvailable) {
      this.nfcStatus = 'error';
      this.nfcMessage = 'NFC is not supported on this device';
      return;
    }

    const tipLink = `https://tips.izinga.co.za/tip?messengerId=${this.userProfile?.id}`;

    try {
      this.nfcStatus = 'writing';
      this.nfcMessage = 'Preparing enhanced NFC card data...';

      const nfcPermission = await (navigator as any).permissions.query({ name: 'nfc' });

      if (nfcPermission.state === 'denied') {
        this.nfcStatus = 'error';
        this.nfcMessage = 'NFC permission is denied. Please enable NFC in your browser settings.';
        return;
      }

      const encoder = new TextEncoder();
      const ndefMessage = {
        records: [
          {
            recordType: "url",
            data: tipLink
          },
          {
            recordType: "text",
            data: encoder.encode(this.userProfile?.name || 'iZinga User'),
            lang: "en"
          }
        ]
      };

      this.nfcMessage = 'Hold your device near an NFC tag to write enhanced card...';

      const nfcWriter = new (window as any).NDEFWriter();
      await nfcWriter.write(ndefMessage);

      this.nfcStatus = 'success';
      this.nfcMessage = 'Enhanced NFC card written successfully!';

      setTimeout(() => {
        this.nfcStatus = 'ready';
        this.nfcMessage = '';
      }, 3000);

    } catch (error: any) {
      console.error('Enhanced NFC write failed:', error);
      this.nfcStatus = 'error';
      this.nfcMessage = 'Failed to write enhanced NFC card. Please try again.';

      setTimeout(() => {
        this.nfcStatus = 'ready';
        this.nfcMessage = '';
      }, 3000);
    }
  }

  clearNFCStatus() {
    this.nfcStatus = 'ready';
    this.nfcMessage = '';
  }
}
