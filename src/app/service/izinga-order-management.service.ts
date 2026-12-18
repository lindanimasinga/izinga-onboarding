import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import {Device, UserProfile, UserConfig, DocType} from '../model/models'
import { BankConfig } from '../model/bank-config';
import { environment } from 'src/environments/environment';
import { catchError, switchMap } from 'rxjs/operators';
import { FirebaseService } from './firebase.service';
import { UserCardLink } from '../model/user-card-link';
import { StoreProfile } from '../model/storeProfile';
import { Order } from '../model/order';
import { StoreSummary } from '../model/store-summary';
import { Payout, PayoutType } from '../payout/payout.component';
import { QuoteApproval } from '../model/quoteApproval';
import {
  ReferralPartnerSummary,
  ReferralPage,
  ReferralPartnerCommissions,
  PayoutPage
} from '../model/referral-partner';

// ── ADR-018 / INVITE-DRV-01 interfaces ────────────────────────────────────

export interface DriverInviteRequest {
  mobileNumber: string;
  name?: string;
  surname?: string;
}

export interface InviteOutcomeResponse {
  outcome: 'CREATED' | 'ALREADY_LINKED' | 'INVITED';
}

/**
 * Response from GET /invite/{code} (public endpoint).
 * Note: storeId contains the contextId — may be a storeId or adminId depending on contextType.
 * Treat this field as "contextId" in logic even though the wire name is storeId (RISK-02).
 */
export interface InviteCodeResponse {
  storeId: string;             // contextId — storeId for STORE, adminId for MESSENGER_ADMIN
  storeName: string | null;
  storeImageUrl: string | null;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';
  expiresAt: string;           // ISO 8601 timestamp
  driverMobileNumber: string;  // masked — e.g. "****1234"
  contextType: 'STORE' | 'MESSENGER_ADMIN';  // added by T-01 backend addendum
}

export interface Lead {
  id: string;
  phone?: string;
  items: { stockId: string; name: string; quantity: number }[];
  fromAddress: string;
  toAddress: string;
  estimatedDeliveryFee: number;
  category?: string;
  distanceKm?: number;
  standardFee?: number;
  standardKm?: number;
  ratePerKm?: number;
  storeType: string;
  storeId: string;
  status: 'CAPTURED' | 'CONTACTED' | 'CONVERTED' | 'CLOSED';
  anonymous: boolean;
  consentGiven: boolean;
  consentTimestamp?: string;
  createdDate: string;
  totalPrice?: number;
}

@Injectable({
  providedIn: 'root'
})
export class IzingaOrderManagementService {


  constructor(private http: HttpClient, private firebaseService: FirebaseService) { }

  get headers(){ 
    return {
    "Content-type": "application/json",
    "app-version": environment.appVersion,
    };
  }

  acceptQuote(orderId: string, quoteApproval: QuoteApproval): Observable<Order> {
    return this.http
      .patch<Order>(`${environment.izingaUrl}/order/${orderId}/quote`, quoteApproval, {headers: this.headers})
      .pipe(
        catchError((error: HttpErrorResponse) => {
          return throwError(error)
        }))
  }

  getAllStores(userId: string): Observable<Array<StoreProfile>> {
    return this.http.get<Array<StoreProfile>>(`${environment.izingaUrl}/store?ownerId=${userId}`, {headers: this.headers})
    .pipe(
      catchError((error: HttpErrorResponse) => {
        return throwError(error)
      }));
  }

  getAllStoresSummary(userId: string): Observable<Array<StoreSummary>> {
    return this.http.get<Array<StoreProfile>>(`${environment.izingaUrl}/store/names?ownerId=${userId}`, {headers: this.headers})
    .pipe(
      catchError((error: HttpErrorResponse) => {
        return throwError(error)
      }));
  }

  getAllStoreOrders(storeId: string): Observable<Array<Order>> {
    return this.http.get<Array<Order>>(`${environment.izingaUrl}/order?storeId=${storeId}`, {headers: this.headers})
    .pipe(
      catchError((error: HttpErrorResponse) => {
        return throwError(error)
      }));
  }

    getAllMessengerOrders(messengerId: string): Observable<Array<Order>> {
    return this.http.get<Array<Order>>(`${environment.izingaUrl}/messenger/order?messengerId=${messengerId}&allStages=true`, {headers: this.headers})
    .pipe(
      catchError((error: HttpErrorResponse) => {
        return throwError(error)
      }));
  }

    getAllMessengerAdminOrders(messengerAdminId: string): Observable<Array<Order>> {
      return this.http.get<Array<Order>>(`${environment.izingaUrl}/messenger/order?messengerAdminId=${messengerAdminId}&allStages=true`, {headers: this.headers})
      .pipe(
        catchError((error: HttpErrorResponse) => {
          return throwError(error)
        }));
    }

    getAllMessengersForAdmin(messengerAdminId: string): Observable<Array<UserProfile>> {
      return this.http.get<Array<UserProfile>>(`${environment.izingaUrl}/user?role=MESSENGER&messengerAdminId=${messengerAdminId}&includePendingUsers=true`, {headers: this.headers})
      .pipe(
        catchError((error: HttpErrorResponse) => {
          return throwError(error)
        }));
    }

    getAllMessengersForStore(storeId: string): Observable<Array<UserProfile>> {
      return this.http.get<Array<UserProfile>>(`${environment.izingaUrl}/user?role=MESSENGER&storeId=${storeId}&includePendingUsers=true`, {headers: this.headers})
      .pipe(
        catchError((error: HttpErrorResponse) => {
          return throwError(error)
        }));
    }

    /**
     * Fetch approved messengers within a bounding box centred on (latitude, longitude).
     * range is in degrees — 1° ≈ 111 km, so 0.1 ≈ 11 km.
     * Returns only profileApproved + termsAccepted users (includePendingUsers defaults to false).
     */
    getMessengersByArea(latitude: number, longitude: number, range: number): Observable<Array<UserProfile>> {
      const params = `role=MESSENGER&latitude=${latitude}&longitude=${longitude}&range=${range}`;
      return this.http.get<Array<UserProfile>>(`${environment.izingaUrl}/user?${params}`, {headers: this.headers})
        .pipe(catchError((error: HttpErrorResponse) => throwError(error)));
    }

  getOrderById(orderId: string): Observable<Order> {
    return this.http
        .get<Order>(`${environment.izingaUrl}/order/${orderId}`, {headers: this.headers})
        .pipe(
          catchError((error: HttpErrorResponse) => {
            return throwError(error)
          }))
  }

  getOrdersInProgress(): Observable<Array<Order>> {
    return this.http.get<Array<Order>>(`${environment.izingaUrl}/order?inProgress=true`, {headers: this.headers})
      .pipe(catchError((error: HttpErrorResponse) => throwError(error)));
  }

  getOrderByIdForMessenger(orderId: string): Observable<Order> {
    return this.http
        .get<Order>(`${environment.izingaUrl}/messenger/order/${orderId}`, {headers: this.headers})
        .pipe(
          catchError((error: HttpErrorResponse) => {
            return throwError(error)
          }))
  }

  messengerAcceptQuote(orderId: string, quoteApproval: QuoteApproval): Observable<Order> {
    return this.http
      .patch<Order>(`${environment.izingaUrl}/messenger/order/${orderId}/quote`, quoteApproval, {headers: this.headers})
      .pipe(
        catchError((error: HttpErrorResponse) => {
          return throwError(error)
        }))
  }

  messengerUpdateStage(orderId: string): Observable<Order> {
    return this.http
        .get<Order>(`${environment.izingaUrl}/messenger/order/${orderId}/nextstage`, {headers: this.headers})
        .pipe(
          catchError((error: HttpErrorResponse) => {
            return throwError(error)
          }))
  }

  updateStage(orderId: string): Observable<Order> {
    return this.http
        .get<Order>(`${environment.izingaUrl}/order/${orderId}/nextstage`, {headers: this.headers})
        .pipe(
          catchError((error: HttpErrorResponse) => {
            return throwError(error)
          }))
  }

  updateStageWithLocation(orderId: string, latitude: number, longitude: number): Observable<Order> {
    const params = { latitude: latitude.toString(), longitude: longitude.toString() };
    return this.http
        .get<Order>(`${environment.izingaUrl}/messenger/order/${orderId}/nextstage`, {headers: this.headers, params})
        .pipe(
          catchError((error: HttpErrorResponse) => {
            return throwError(error)
          }))
  }

  cancelOrder(orderId: string): Observable<Order> {
    return this.http
        .delete<Order>(`${environment.izingaUrl}/order/${orderId}`, {headers: this.headers})
        .pipe(
          catchError((error: HttpErrorResponse) => {
            return throwError(error)
          }))
  }

  getStoreById(id : string): Observable<StoreProfile> {
    return this.http.get<StoreProfile>(`${environment.izingaUrl}/store/${id}`, {headers: this.headers})
    .pipe(
      catchError((error: HttpErrorResponse) => {
        return throwError(error)
      }));
  }

  getPayouts(userId: string, fromDate: Date, toDate: Date, payoutType: PayoutType): Observable<Payout[]> {
    return this.http.get<Payout[]>(`${environment.izingaUrl}/recon/payout?fromDate=${fromDate.toISOString()}&toDate=${toDate.toISOString()}&toId=${userId}&payoutType=${payoutType}`, {headers: this.headers})
    .pipe(
      catchError((error: HttpErrorResponse) => {
        return throwError(error)
      }));
  }

  getTeamPayouts(messengerAdminId: string, fromDate: Date, toDate: Date): Observable<Payout[]> {
    return this.http.get<Payout[]>(`${environment.izingaUrl}/recon/payout?fromDate=${fromDate.toISOString()}&toDate=${toDate.toISOString()}&messengerAdminId=${messengerAdminId}&payoutType=${PayoutType.MESSENGER}`, {headers: this.headers})
    .pipe(
      catchError((error: HttpErrorResponse) => {
        return throwError(error)
      }));
  }

  // ADR-018: store write endpoints now require Firebase JWT. Both createStore()
  // and updateStore() attach an Authorization Bearer header so that once the
  // backend (ijudi-api) enables the Spring Security filter on POST/PATCH /store,
  // these calls will not 401. Pattern mirrors assignReferralCode() / fetchAllStores().
  updateStore(storeProfile: StoreProfile): Observable<StoreProfile> {
    return this.firebaseService.getFirebaseIdToken().pipe(
      switchMap(token => {
        const headers = new HttpHeaders({ ...this.headers, 'Authorization': `Bearer ${token}` });
        return this.http.patch<StoreProfile>(
          `${environment.izingaUrl}/store/${storeProfile.id}`,
          storeProfile,
          { headers }
        );
      }),
      catchError((error: HttpErrorResponse) => throwError(error))
    );
  }

  createStore(storeProfile: StoreProfile): Observable<StoreProfile> {
    // FIX-01 (RP-005b): backend StoreController.create() reads referralCode via
    // @RequestParam (URL query param), NOT from the request body. Strip it from
    // the body and send as a query param so attribution is not silently dropped.
    // ADR-018: requires Firebase JWT — Bearer token attached via getFirebaseIdToken().
    const params: Record<string, string> = {};
    if (storeProfile.referralCode) {
      params['referralCode'] = storeProfile.referralCode;
    }
    const body = { ...storeProfile };
    delete body.referralCode;
    return this.firebaseService.getFirebaseIdToken().pipe(
      switchMap(token => {
        const headers = new HttpHeaders({ ...this.headers, 'Authorization': `Bearer ${token}` });
        return this.http.post<StoreProfile>(`${environment.izingaUrl}/store`, body, { headers, params });
      }),
      catchError((error: HttpErrorResponse) => throwError(error))
    );
  }

  /**
   * TIER-BILLING-01 (T-11): Initiate a PayFast subscription checkout for a Premium tier.
   *
   * Calls POST /merchant/subscription/initiate with the tier selected during onboarding.
   * The storeId is resolved server-side from the Firebase JWT (IDOR prevention — not sent
   * in the request body).
   *
   * Returns a map of signed PayFast form parameters.  The caller is responsible for
   * constructing and auto-submitting the hidden form to environment.payFastUrl.
   *
   * HTTP 409: subscription already ACTIVE — caller navigates to dashboard.
   * HTTP 422: ICA not accepted — should not reach this point in the onboarding flow,
   *           but handled by the caller's error state.
   * HTTP 400: invalid tier (caller is responsible for only passing PREMIUM_1/PREMIUM_2).
   */
  initiateSubscription(tier: 'PREMIUM_1' | 'PREMIUM_2'): Observable<{ [key: string]: string }> {
    return this.firebaseService.getFirebaseIdToken().pipe(
      switchMap(token => {
        const headers = new HttpHeaders({ ...this.headers, 'Authorization': `Bearer ${token}` });
        return this.http.post<{ [key: string]: string }>(
          `${environment.izingaUrl}/merchant/subscription/initiate`,
          { tier },
          { headers }
        );
      }),
      catchError((error: HttpErrorResponse) => throwError(error))
    );
  }

  updateDeviceToUser(device: Device, id: string)  : Observable<Device> {
    return this.http
        .patch<UserProfile>(`${environment.izingaUrl}/device/${id}`, device, {headers: this.headers})
        .pipe(
          catchError((error: HttpErrorResponse) => {
            return throwError(error)
          }))
  }

  registerDeviceToUser(device: Device)  : Observable<Device> {
    return this.http
        .post<UserProfile>(`${environment.izingaUrl}/device`, device, {headers: this.headers})
        .pipe(
          catchError((error: HttpErrorResponse) => {
            return throwError(error)
          }))
  }

  registerCustomer(userProfile: UserProfile) : Observable<UserProfile> {
    return this.http
        .post<UserProfile>(`${environment.izingaUrl}/user`, userProfile, {headers: this.headers})
        .pipe(
          catchError((error: HttpErrorResponse) => {
            return throwError(error)
          }))
  }

  // BREACH-2026-002 / ijudi-api v1.19.0 (prod 2026-12-04): PATCH /user/:id,
  // DELETE /user/:id, and GET /user/pending-approvals are now ADMIN/auth-gated
  // in Spring Security.  All three callers must supply a Firebase JWT Bearer token.
  // Pattern follows ADR-018 — identical to updateStore() / createStore() above.
  updateCustomer(userProfile: UserProfile) : Observable<UserProfile> {
    return this.firebaseService.getFirebaseIdToken().pipe(
      switchMap(token => {
        const headers = new HttpHeaders({ ...this.headers, 'Authorization': `Bearer ${token}` });
        return this.http.patch<UserProfile>(`${environment.izingaUrl}/user/${userProfile.id}`, userProfile, { headers });
      }),
      catchError((error: HttpErrorResponse) => throwError(error))
    );
  }

  deleteUser(userId: string): Observable<any> {
    return this.firebaseService.getFirebaseIdToken().pipe(
      switchMap(token => {
        const headers = new HttpHeaders({ ...this.headers, 'Authorization': `Bearer ${token}` });
        return this.http.delete<any>(`${environment.izingaUrl}/user/${userId}`, { headers });
      }),
      catchError((error: HttpErrorResponse) => throwError(error))
    );
  }

  getPendingApprovals(): Observable<UserProfile[]> {
    return this.firebaseService.getFirebaseIdToken().pipe(
      switchMap(token => {
        const headers = new HttpHeaders({ ...this.headers, 'Authorization': `Bearer ${token}` });
        return this.http.get<UserProfile[]>(`${environment.izingaUrl}/user/pending-approvals`, { headers });
      }),
      catchError((error: HttpErrorResponse) => {
        console.error('Error fetching pending approvals:', error);
        return throwError(error);
      })
    );
  }

  // SEC-LC-01: POST /linkCode is now auth-gated.
  // Firebase JWT Bearer token required so only the account holder can bind a tip card.
  // Pattern follows BREACH-2026-002 — identical to updateCustomer() / deleteUser() above.
  linkCard(userProfile: UserProfile, cardId: string): Observable<UserCardLink> {
    const userCardLink = {
      'userId': userProfile.id,
      'linkCode': cardId.trim().toUpperCase()
    };
    return this.firebaseService.getFirebaseIdToken().pipe(
      switchMap(token => {
        const headers = new HttpHeaders({ ...this.headers, 'Authorization': `Bearer ${token}` });
        return this.http.post<UserCardLink>(`${environment.izingaUrl}/linkCode`, userCardLink, { headers });
      }),
      catchError((error: HttpErrorResponse) => throwError(error))
    );
  }

  // SEC-PII-01: GET /user/** is now auth-gated in ijudi-api.  Every caller already
  // runs after Firebase OTP sign-in, so getFirebaseIdToken() will always have a user.
  // Pattern follows BREACH-2026-002 — identical to updateCustomer() / deleteUser() above.
  getCustomerByPhoneNumber(mobileNumber: string): Observable<UserProfile> {
    return this.firebaseService.getFirebaseIdToken().pipe(
      switchMap(token => {
        const headers = new HttpHeaders({ ...this.headers, 'Authorization': `Bearer ${token}` });
        return this.http.get<UserProfile>(`${environment.izingaUrl}/user/${mobileNumber}`, { headers });
      }),
      catchError((error: HttpErrorResponse) => throwError(error))
    );
  }

  getCustomerById(customerId: string): Observable<UserProfile> {
    return this.firebaseService.getFirebaseIdToken().pipe(
      switchMap(token => {
        const headers = new HttpHeaders({ ...this.headers, 'Authorization': `Bearer ${token}` });
        return this.http.get<UserProfile>(`${environment.izingaUrl}/user/${customerId}`, { headers });
      }),
      catchError((error: HttpErrorResponse) => throwError(error))
    );
  }

  getUserConfig(): Observable<Array<UserConfig>> {
    return this.http
        .get<Array<UserConfig>>(`${environment.izingaUrl}/user-config`, {headers: this.headers})
        .pipe(
          catchError((error: HttpErrorResponse) => {
            return throwError(error)
          }))
  }

  createUserConfig(userConfig: UserConfig): Observable<UserConfig> {
    return this.http
        .post<UserConfig>(`${environment.izingaUrl}/user-config`, userConfig, {headers: this.headers})
        .pipe(
          catchError((error: HttpErrorResponse) => {
            return throwError(error)
          }))
  }

  updateUserConfig(name: string, userConfig: UserConfig): Observable<UserConfig> {
    return this.http
        .patch<UserConfig>(`${environment.izingaUrl}/user-config/${name}`, userConfig, {headers: this.headers})
        .pipe(
          catchError((error: HttpErrorResponse) => {
            return throwError(error)
          }))
  }

  deleteUserConfig(name: string): Observable<any> {
    return this.http
        .delete<any>(`${environment.izingaUrl}/user-config/${name}`, {headers: this.headers})
        .pipe(
          catchError((error: HttpErrorResponse) => {
            return throwError(error)
          }))
  }

  getBankConfigs(): Observable<Array<BankConfig>> {
    return this.http
        .get<Array<BankConfig>>(`${environment.izingaUrl}/bank/config/all`, {headers: this.headers})
        .pipe(
          catchError((error: HttpErrorResponse) => {
            return throwError(error)
          }))
  }

    // New headers for file upload (multipart/form-data)
    get uploadHeaders(){
      return {
        "app-version": environment.appVersion,
      };
    }
  
    // New method to upload a file
    uploadFile(file: File, metaData: boolean, docType?: DocType | undefined, docMeta?: UserConfig | undefined): Observable<{[key: string]: any}> {
      const formData: FormData = new FormData();
      formData.append('file', file);
      
      // Build URL with metadata parameter and optional docType
      let url = `${environment.izingaUrl}/document?metadata=${metaData}`;
      if (docType) {
        url += `&docType=${docType}`;
      }

      if (docMeta) {
        var dataAsString = JSON.stringify(docMeta);
        //url encoding to handle special characters
        dataAsString = encodeURIComponent(dataAsString);
        url += `&docData=${dataAsString}`;
      }
      
      return this.http.post<{[key: string]: any}>(url, formData, {headers: this.uploadHeaders}).pipe(
        catchError((error: HttpErrorResponse) => {
          return throwError(error);
        })
      );
    }

    // Restricted Regions API methods
    getRestrictedRegions(): Observable<any[]> {
      return this.http.get<any[]>(`${environment.izingaUrl}/restricted-regions`, {headers: this.headers})
        .pipe(
          catchError((error: HttpErrorResponse) => {
            return throwError(error);
          })
        );
    }

    updateRestrictedRegionStatus(regionId: string, isActive: boolean): Observable<any> {
      return this.http.put<any>(`${environment.izingaUrl}/restricted-regions/${regionId}/status`, 
        { isActive }, 
        {headers: this.headers}
      ).pipe(
        catchError((error: HttpErrorResponse) => {
          return throwError(error);
        })
      );
    }

    deleteRestrictedRegion(regionId: string): Observable<any> {
      return this.http.delete<any>(`${environment.izingaUrl}/restricted-regions/${regionId}`, {headers: this.headers})
        .pipe(
          catchError((error: HttpErrorResponse) => {
            return throwError(error);
          })
        );
    }

    createRestrictedRegion(regionData: any): Observable<any> {
      return this.http.post<any>(`${environment.izingaUrl}/restricted-regions`, regionData, {headers: this.headers})
        .pipe(
          catchError((error: HttpErrorResponse) => {
            return throwError(error);
          })
        );
    }

    getRestrictedRegion(regionId: string): Observable<any> {
      return this.http.get<any>(`${environment.izingaUrl}/restricted-regions/${regionId}`, {headers: this.headers})
        .pipe(
          catchError((error: HttpErrorResponse) => {
            return throwError(error);
          })
        );
    }

    updateRestrictedRegion(regionId: string, regionData: any): Observable<any> {
      return this.http.patch<any>(`${environment.izingaUrl}/restricted-regions/${regionId}`, regionData, {headers: this.headers})
        .pipe(
          catchError((error: HttpErrorResponse) => {
            return throwError(error);
          })
        );
    }

    // RP-003/RP-002: Assign a referral code to the REFERRAL_PARTNER user identified by userId.
    // Idempotent — returns the existing code if already assigned. Called immediately after
    // the partner accepts the ICA in ReferralPartnerEnrollmentComponent.
    // Backend: POST /user/{userId}/referral-code — requires ADMIN role OR self (#userId == auth.name).
    assignReferralCode(userId: string): Observable<UserProfile> {
      return this.firebaseService.getFirebaseIdToken().pipe(
        switchMap(token => {
          const headers = new HttpHeaders({ ...this.headers, 'Authorization': `Bearer ${token}` });
          return this.http.post<UserProfile>(
            `${environment.izingaUrl}/user/${userId}/referral-code`,
            null,
            { headers }
          );
        }),
        catchError((error: HttpErrorResponse) => throwError(error))
      );
    }

    // RP-010: Referral Partner dashboard endpoints — all REFERRAL_PARTNER-scoped, auth via JWT.
    // Never pass a partnerId param — the backend derives it from the JWT subject.

    getReferralPartnerSummary(): Observable<ReferralPartnerSummary> {
      return this.firebaseService.getFirebaseIdToken().pipe(
        switchMap(token => {
          const headers = new HttpHeaders({ ...this.headers, 'Authorization': `Bearer ${token}` });
          return this.http.get<ReferralPartnerSummary>(`${environment.izingaUrl}/referral-partner/me/summary`, { headers });
        }),
        catchError((error: HttpErrorResponse) => throwError(error))
      );
    }

    getReferralPartnerReferrals(page: number = 0, size: number = 20): Observable<ReferralPage> {
      return this.firebaseService.getFirebaseIdToken().pipe(
        switchMap(token => {
          const headers = new HttpHeaders({ ...this.headers, 'Authorization': `Bearer ${token}` });
          return this.http.get<ReferralPage>(
            `${environment.izingaUrl}/referral-partner/me/referrals?page=${page}&size=${size}`,
            { headers }
          );
        }),
        catchError((error: HttpErrorResponse) => throwError(error))
      );
    }

    getReferralPartnerCommissions(): Observable<ReferralPartnerCommissions> {
      return this.firebaseService.getFirebaseIdToken().pipe(
        switchMap(token => {
          const headers = new HttpHeaders({ ...this.headers, 'Authorization': `Bearer ${token}` });
          return this.http.get<ReferralPartnerCommissions>(`${environment.izingaUrl}/referral-partner/me/commissions`, { headers });
        }),
        catchError((error: HttpErrorResponse) => throwError(error))
      );
    }

    getReferralPartnerPayouts(page: number = 0, size: number = 20): Observable<PayoutPage> {
      return this.firebaseService.getFirebaseIdToken().pipe(
        switchMap(token => {
          const headers = new HttpHeaders({ ...this.headers, 'Authorization': `Bearer ${token}` });
          return this.http.get<PayoutPage>(
            `${environment.izingaUrl}/recon/referral-partner/me/payouts?page=${page}&size=${size}`,
            { headers }
          );
        }),
        catchError((error: HttpErrorResponse) => throwError(error))
      );
    }

    notifyNewMessage(chatSessionId: string, messageId: string): Observable<any> {
      return this.http.get<any>(`${environment.izingaUrl}/forward/chatSession/${chatSessionId}/message/${messageId}`, {headers: this.headers})
        .pipe(
          catchError((error: HttpErrorResponse) => {
            return throwError(error);
          })
        );
    }

    getLeads(storeType: string = 'MOVERS'): Observable<Lead[]> {
      return this.firebaseService.getFirebaseIdToken().pipe(
        switchMap(token => {
          const headers = new HttpHeaders({
            ...this.headers,
            'Authorization': `Bearer ${token}`
          });
          return this.http.get<Lead[]>(`${environment.izingaUrl}/v2/leads?storeType=${storeType}`, { headers });
        }),
        catchError((error: HttpErrorResponse) => throwError(error))
      );
    }

    updateLeadStatus(id: string, status: string): Observable<Lead> {
      return this.firebaseService.getFirebaseIdToken().pipe(
        switchMap(token => {
          const headers = new HttpHeaders({
            ...this.headers,
            'Authorization': `Bearer ${token}`
          });
          return this.http.patch<Lead>(`${environment.izingaUrl}/v2/leads/${id}/status`, { status }, { headers });
        }),
        catchError((error: HttpErrorResponse) => throwError(error))
      );
    }

    // #64 recon support — ADMIN-scoped: fetch all stores without an ownerId filter.
    // Requires ADMIN role; auth via Firebase Bearer token.
    fetchAllStores(): Observable<Array<StoreProfile>> {
      return this.firebaseService.getFirebaseIdToken().pipe(
        switchMap(token => {
          const headers = new HttpHeaders({ ...this.headers, 'Authorization': `Bearer ${token}` });
          return this.http.get<Array<StoreProfile>>(`${environment.izingaUrl}/store`, { headers });
        }),
        catchError((error: HttpErrorResponse) => throwError(error))
      );
    }

    // WhatsApp OTP — unauthenticated login flow (no Bearer token required).
    sendWhatsAppOtp(mobileNumber: string): Observable<void> {
      return this.http
        .post<void>(`${environment.izingaUrl}/auth/whatsapp/otp/send`, { mobileNumber }, { headers: this.headers })
        .pipe(
          catchError((error: HttpErrorResponse) => throwError(error))
        );
    }

    verifyWhatsAppOtp(mobileNumber: string, code: string): Observable<{ customToken: string }> {
      return this.http
        .post<{ customToken: string }>(`${environment.izingaUrl}/auth/whatsapp/otp/verify`, { mobileNumber, code }, { headers: this.headers })
        .pipe(
          catchError((error: HttpErrorResponse) => throwError(error))
        );
    }

    // ── ADR-018 / INVITE-DRV-01 ──────────────────────────────────────────────

    /**
     * POST /store/{storeId}/invite
     * Invite a driver to join a store team. Five possible outcomes:
     * CREATED (201), ALREADY_LINKED (200), INVITED new (201), INVITED idempotent (200), CONFLICT (409).
     */
    inviteDriverToStore(storeId: string, request: DriverInviteRequest): Observable<InviteOutcomeResponse> {
      return this.firebaseService.getFirebaseIdToken().pipe(
        switchMap(token => {
          const headers = new HttpHeaders({ ...this.headers, 'Authorization': `Bearer ${token}` });
          return this.http.post<InviteOutcomeResponse>(
            `${environment.izingaUrl}/store/${storeId}/invite`,
            request,
            { headers }
          );
        }),
        catchError((error: HttpErrorResponse) => throwError(error))
      );
    }

    /**
     * POST /messenger-admin/{adminId}/invite
     * Invite a driver to join a messenger-admin's team.
     */
    inviteDriverToMessengerAdmin(adminId: string, request: DriverInviteRequest): Observable<InviteOutcomeResponse> {
      return this.firebaseService.getFirebaseIdToken().pipe(
        switchMap(token => {
          const headers = new HttpHeaders({ ...this.headers, 'Authorization': `Bearer ${token}` });
          return this.http.post<InviteOutcomeResponse>(
            `${environment.izingaUrl}/messenger-admin/${adminId}/invite`,
            request,
            { headers }
          );
        }),
        catchError((error: HttpErrorResponse) => throwError(error))
      );
    }

    /**
     * GET /invite/{code} — PUBLIC, no Authorization header.
     * Returns invite details for the driver landing page.
     * Must NOT include the Firebase token — the driver may not be logged in.
     */
    getInviteByCode(code: string): Observable<InviteCodeResponse> {
      // Deliberately use only this.headers (Content-Type + app-version), NO Bearer token.
      return this.http
        .get<InviteCodeResponse>(`${environment.izingaUrl}/invite/${code}`, { headers: this.headers })
        .pipe(
          catchError((error: HttpErrorResponse) => throwError(error))
        );
    }

    /**
     * POST /store/{storeId}/invite/{code}/accept
     * Authenticated driver accepts a store invite.
     */
    acceptStoreInvite(storeId: string, code: string): Observable<void> {
      return this.firebaseService.getFirebaseIdToken().pipe(
        switchMap(token => {
          const headers = new HttpHeaders({ ...this.headers, 'Authorization': `Bearer ${token}` });
          return this.http.post<void>(
            `${environment.izingaUrl}/store/${storeId}/invite/${code}/accept`,
            {},
            { headers }
          );
        }),
        catchError((error: HttpErrorResponse) => throwError(error))
      );
    }

    /**
     * POST /store/{storeId}/invite/{code}/reject
     * Authenticated driver rejects a store invite.
     */
    rejectStoreInvite(storeId: string, code: string, reason?: string): Observable<void> {
      return this.firebaseService.getFirebaseIdToken().pipe(
        switchMap(token => {
          const headers = new HttpHeaders({ ...this.headers, 'Authorization': `Bearer ${token}` });
          const body = reason ? { reason } : {};
          return this.http.post<void>(
            `${environment.izingaUrl}/store/${storeId}/invite/${code}/reject`,
            body,
            { headers }
          );
        }),
        catchError((error: HttpErrorResponse) => throwError(error))
      );
    }

    /**
     * POST /messenger-admin/{adminId}/invite/{code}/accept
     * Authenticated driver accepts a messenger-admin invite.
     */
    acceptMessengerAdminInvite(adminId: string, code: string): Observable<void> {
      return this.firebaseService.getFirebaseIdToken().pipe(
        switchMap(token => {
          const headers = new HttpHeaders({ ...this.headers, 'Authorization': `Bearer ${token}` });
          return this.http.post<void>(
            `${environment.izingaUrl}/messenger-admin/${adminId}/invite/${code}/accept`,
            {},
            { headers }
          );
        }),
        catchError((error: HttpErrorResponse) => throwError(error))
      );
    }

    /**
     * POST /messenger-admin/{adminId}/invite/{code}/reject
     * Authenticated driver rejects a messenger-admin invite.
     */
    rejectMessengerAdminInvite(adminId: string, code: string, reason?: string): Observable<void> {
      return this.firebaseService.getFirebaseIdToken().pipe(
        switchMap(token => {
          const headers = new HttpHeaders({ ...this.headers, 'Authorization': `Bearer ${token}` });
          const body = reason ? { reason } : {};
          return this.http.post<void>(
            `${environment.izingaUrl}/messenger-admin/${adminId}/invite/${code}/reject`,
            body,
            { headers }
          );
        }),
        catchError((error: HttpErrorResponse) => throwError(error))
      );
    }
}
