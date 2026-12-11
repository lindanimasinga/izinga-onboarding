import { Component, OnInit } from '@angular/core';
import { Router, NavigationEnd, ActivatedRoute } from '@angular/router';
import { filter } from 'rxjs/operators';
import { StorageService } from './service/storage-service.service';
import { FirebaseService } from './service/firebase.service';
import { PendingLinkCodeService } from './service/pending-link-code.service';
import { Title, Meta } from '@angular/platform-browser';
import { environment } from 'src/environments/environment';

const prefersDarkScheme = window.matchMedia("(prefers-color-scheme: dark)");
document.body.classList.toggle('dark-theme', prefersDarkScheme.matches);
type UserType = '' | 'shop' | 'individual' | 'driver' | 'ambassador' | 'referral-partner';

interface WelcomeHeroCopy {
  heading: string;
  description: string;
}

interface SignupCardCopy {
  title: string;
  description: string;
  cta: string;
  route: string;
}

interface SeoConfig {
  title: string;
  description: string;
  keywords: string;
  ogTitle: string;
  ogDescription: string;
  twitterTitle: string;
  twitterDescription: string;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  title = 'izinga business';
  userType: UserType = environment.userTypeConfig.defaultUserType as UserType;
  readonly currentYear = new Date().getFullYear();

  get dashboardRoute(): string {
    if (!this.storageService.phoneNumber) return '/';
    if (this.userType === 'shop') return '/business/dashboard';
    if (this.userType === 'driver' || this.userType === 'individual' || this.userType === 'ambassador') return '/indivisuals/dashboard';
    if (this.userType === 'referral-partner') {
      // Route enrolled partners to their dashboard; unenrolled to the enrollment page.
      // Mirrors the REFERRAL_PARTNER branch in welcome-selection.component.ts ngOnInit.
      return this.storageService.userProfile?.icaAccepted
        ? '/indivisuals/rp-referral-code'
        : '/referral-partner/enroll';
    }
    return '/';
  }

  constructor(private router: Router, private storageService: StorageService,
    private firebaseService: FirebaseService, private activatedRoute: ActivatedRoute,
    private titleService: Title,
    private metaService: Meta,
    private pendingLinkCodeService: PendingLinkCodeService) { }

  ngOnInit(): void {

    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
    const hostUserType = this.getUserTypeFromHostname(hostname);
    console.log('Hostname:', hostname, 'Mapped user type:', hostUserType);
    if (hostUserType) {
      this.setUserType(hostUserType);
      console.log('User type from hostname:', this.userType);
    } else {
      this.updateBodyClass();
      this.updateManifest();
      this.updateSeo();
    }

    this.activatedRoute.queryParams.subscribe(params => {
      console.log("User profile on welcome page:", params);
      if (!hostUserType && params['type']) {
        this.setUserType(params['type']);
        console.log("User type from query params: " + this.userType);
      }
      // REQ-21: dev-only userType query param override (?userType=driver etc.)
      if (!environment.production && params['userType']) {
        this.setUserType(params['userType'] as UserType);
        console.log("Dev userType override from query param: " + this.userType);
      }
      // ONB-LC-01: Capture linkCode from URL and persist for profile prefill.
      // Only writes for the individual flow (earn.izinga.co.za or ?type=individual).
      // Invalid codes are silently ignored by PendingLinkCodeService.save().
      if (this.userType === 'individual' && params['linkCode']) {
        this.pendingLinkCodeService.save(params['linkCode']);
        // Remove linkCode from the address bar so it does not re-trigger on
        // subsequent navigations and is not stored in browser history.
        // queryParamsHandling: 'merge' preserves the existing ?type= param so
        // the individual flow routing is not disrupted.
        this.router.navigate([], {
          queryParams: { linkCode: null },
          queryParamsHandling: 'merge',
          replaceUrl: true
        });
      }
    });

    // Scroll to top on route change
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      // Capture this navigation's generation BEFORE scheduling the timer.
      // If a component's ngOnInit immediately calls router.navigate() (a
      // redirect), another NavigationEnd fires and increments the counter.
      // The timer below only runs when its captured generation still matches
      // the counter — meaning no newer navigation has since fired.  This
      // prevents an intermediate timer (for the source page) from running
      // and undoing the state that the final-page timer is about to set.
      const gen = ++this.storageService._navGen;
      setTimeout(() => {
        if (this.storageService._navGen !== gen) {
          // A newer NavigationEnd has already fired — skip this stale timer.
          return;
        }
        window.scrollTo(0, 0);
        // Promote a redirect-set pending message to the visible infoMessage,
        // or clear a stale one when no pending message is waiting.
        this.storageService.infoMessage = this.storageService.pendingInfoMessage;
        this.storageService.pendingInfoMessage = undefined;
      }, 1) // Scroll to top
    });
    this.firebaseService.requestPermission();
    // Start listening for messages
    this.firebaseService.listen();
  }

  get errorMessage() {
    return this.storageService.errorMessage
  }

  get infoMessage() {
    return this.storageService.infoMessage
  }

  private getUserTypeFromHostname(hostname: string): string | undefined {
    const normalizedHostname = hostname.toLowerCase();
    return environment.userTypeConfig.hostnameToUserType[normalizedHostname as keyof typeof environment.userTypeConfig.hostnameToUserType];
  }

  private normalizeUserType(userType?: string): UserType {
    if (userType === '' || userType === 'shop' || userType === 'individual' || userType === 'driver' || userType === 'ambassador' || userType === 'referral-partner') {
      return userType;
    }

    return environment.userTypeConfig.defaultUserType as UserType;
  }

  private setUserType(userType?: string): void {
    this.userType = this.normalizeUserType(userType);
    this.storageService.userType = this.userType;
    this.updateBodyClass();
    this.updateManifest();
    this.updateSeo();
  }

  private updateBodyClass(): void {
    if (typeof document === 'undefined') {
      return;
    }

    if (this.userType === 'shop' || this.userType === 'driver' || this.userType === 'individual') {
      document.body.classList.add(environment.userTypeConfig.bodyClassByUserType[this.userType]);
    } else if (this.userType === 'ambassador' || this.userType === 'referral-partner') {
      // ambassador and referral-partner share the driver/teal colour theme
      document.body.classList.add('driver');
    }
  }

  private updateManifest(): void {
    if (typeof document === 'undefined') {
      return;
    }

    const manifestLink = document.getElementById('app-manifest-link') as HTMLLinkElement | null;
    if (!manifestLink) {
      return;
    }

    if (this.userType === 'shop' || this.userType === 'driver' || this.userType === 'individual') {
      manifestLink.href = environment.userTypeConfig.manifestByUserType[this.userType];
    } else if (this.userType === 'ambassador' || this.userType === 'referral-partner') {
      // ambassador and referral-partner reuse the driver manifest (teal PWA icon)
      manifestLink.href = environment.userTypeConfig.manifestByUserType['driver'];
    }
  }

  private updateSeo(): void {
    if (this.userType !== 'shop' && this.userType !== 'driver' && this.userType !== 'individual' && this.userType !== 'ambassador' && this.userType !== 'referral-partner') {
      return;
    }

    // ambassador piggybacks on the driver SEO config; referral-partner has its own entry
    const resolvedSeoType = this.userType === 'ambassador' ? 'driver' : this.userType;
    const seo = environment.userTypeConfig.seo[resolvedSeoType] as SeoConfig;

    this.titleService.setTitle(seo.title);
    this.metaService.updateTag({ name: 'description', content: seo.description });
    this.metaService.updateTag({ name: 'keywords', content: seo.keywords });

    this.metaService.updateTag({ property: 'og:title', content: seo.ogTitle });
    this.metaService.updateTag({ property: 'og:description', content: seo.ogDescription });

    this.metaService.updateTag({ name: 'twitter:title', content: seo.twitterTitle });
    this.metaService.updateTag({ name: 'twitter:description', content: seo.twitterDescription });
  }
}
