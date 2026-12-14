import { NgModule, isDevMode } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { PhoneVerificationComponent } from './phone-verification/phone-verification.component';
import { FormsModule } from '@angular/forms';
import { IzingaOrderManagementService } from './service/izinga-order-management.service';
import { FirebaseService } from './service/firebase.service';
import { HttpClientModule } from '@angular/common/http';
import { UserInfoComponent } from './user-info/user-info.component';
import { UserUpdateComponent } from './user-update/user-update.component';
import { WelcomeIndivisualsComponent } from './welcome-indivisuals/welcome.component';
import { QRCodeModule } from 'angularx-qrcode';
import { WelcomeBusinessComponent } from './welcome-business/welcome-business.component';
import { WelcomeSelectionComponent } from './welcome/welcome-selection.component';
import { BusinessUpdateComponent } from './business-update/business-update.component';
import { DatePipe, DecimalPipe } from '@angular/common';
import { DashboardComponent } from './dashboard/dashboard.component';
import { StorageService } from './service/storage-service.service';
import { StockItemComponent } from './stock-item/stock-item.component';
import { StockUpdateComponent } from './stock-update/stock-update.component';
import { StoreCardComponent } from './store-card/store-card.component';
import { BusinessesComponent } from './businesses/businesses.component';
import { OrderCardComponent } from './order-card/order-card.component';
import { OrdersComponent } from './orders/orders.component';
import { OrderItemHistoryComponent } from './order-item-history/order-item-history.component';
import { ServiceWorkerModule } from '@angular/service-worker';
import { PayoutComponent } from './payout/payout.component';
import { MessengerPayoutComponent } from './messenger-payout/messenger-payout.component';
import { PayoutCardComponent } from './payout-card/payout-card.component';
import { PayoutDetailsComponent } from './payout-details/payout-details.component';
import { PayoutOdersComponent } from './payout-oders/payout-oders.component';
import { PlaceAutocompleteComponent } from './place-autocomplete/place-autocomplete.component';
import { TermsConditionsComponent } from './terms-conditions/terms-conditions.component';
import { PendingApprovalsComponent } from './pending-approvals/pending-approvals.component';
import { RestrictedRegionsComponent } from './restricted-regions/restricted-regions.component';
import { AddRestrictedRegionComponent } from './add-restricted-region/add-restricted-region.component';
import { MessangerOrderComponent } from './quote-approval/quote-approval.component';
import { MessangerOrdersComponent } from './messanger-orders/messanger-orders.component';
import { ChatSessionsComponent } from './chat-sessions/chat-sessions.component';
import { SignupWelcomeComponent } from './signup-welcome/signup-welcome.component';
import { PrivacyPolicyComponent } from './privacy-policy/privacy-policy.component';
import { LegalInfoComponent } from './legal-info/legal-info.component';
import { UserManagementComponent } from './user-management/user-management.component';
import { TeamMessengersComponent } from './team-messengers/team-messengers.component';
import { StoreMessengersComponent } from './store-messengers/store-messengers.component';
import { TeamDeliveriesComponent } from './team-deliveries/team-deliveries.component';
import { UserConfigManagementComponent } from './user-config-management/user-config-management.component';
import { AdminOrdersComponent } from './admin-orders/admin-orders.component';
import { QuotesComponent } from './quotes/quotes.component';
import { AmbassadorQrComponent } from './ambassador-qr/ambassador-qr.component';
import { ReferralPartnerEnrollmentComponent } from './referral-partner-enrollment/referral-partner-enrollment.component';
import { ReferralPartnerDashboardComponent } from './referral-partner-dashboard/referral-partner-dashboard.component';
import { ReconDashboardComponent } from './admin/recon-dashboard/recon-dashboard.component';
import { ReconComponent } from './admin/recon/recon.component';
import { QrCardGeneratorComponent } from './admin/qr-card-generator/qr-card-generator.component';
import { PayoutOrdersComponent as ReconPayoutOrdersComponent } from './admin/recon/payout-orders/payout-orders.component';
import { PostIcaTrainingComponent } from './post-ica-training/post-ica-training.component';
import { TierSelectionComponent } from './tier-selection/tier-selection.component';
import { SubscriptionCheckoutComponent } from './subscription-checkout/subscription-checkout.component';
import { SubscriptionSuccessComponent } from './subscription-success/subscription-success.component';
import { SubscriptionCancelComponent } from './subscription-cancel/subscription-cancel.component';
import { StoreInviteComponent } from './store-invite/store-invite.component';
import { EwalletHelpComponent } from './ewallet-help/ewallet-help.component';

@NgModule({
  declarations: [
    AppComponent,
    PhoneVerificationComponent,
    UserInfoComponent,
    UserUpdateComponent,
    WelcomeIndivisualsComponent,
    WelcomeSelectionComponent,
    WelcomeBusinessComponent,
    BusinessUpdateComponent,
    DashboardComponent,
    StockItemComponent,
    StockUpdateComponent,
    StoreCardComponent,
    BusinessesComponent,
    OrderCardComponent,
    OrdersComponent,
    OrderItemHistoryComponent,
    PayoutComponent,
    MessengerPayoutComponent,
    PayoutCardComponent,
    PayoutDetailsComponent,
    PayoutOdersComponent,
    PlaceAutocompleteComponent,
    TermsConditionsComponent,
    PendingApprovalsComponent,
    RestrictedRegionsComponent,
    AddRestrictedRegionComponent,
    MessangerOrderComponent,
    MessangerOrdersComponent,
    ChatSessionsComponent,
    SignupWelcomeComponent,
    PrivacyPolicyComponent,
    LegalInfoComponent,
    UserManagementComponent,
    TeamMessengersComponent,
    StoreMessengersComponent,
    TeamDeliveriesComponent,
    UserConfigManagementComponent,
    AdminOrdersComponent,
    QuotesComponent,
    AmbassadorQrComponent,
    ReferralPartnerEnrollmentComponent,
    ReferralPartnerDashboardComponent,
    ReconDashboardComponent,
    ReconComponent,
    ReconPayoutOrdersComponent,
    QrCardGeneratorComponent,
    PostIcaTrainingComponent,
    TierSelectionComponent,
    SubscriptionCheckoutComponent,
    SubscriptionSuccessComponent,
    SubscriptionCancelComponent,
    StoreInviteComponent,
    EwalletHelpComponent,
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    FormsModule,
    HttpClientModule,
    QRCodeModule,
    ServiceWorkerModule.register('ngsw-worker.js', {
      enabled: !isDevMode(),
      // Register the ServiceWorker as soon as the application is stable
      // or after 30 seconds (whichever comes first).
      registrationStrategy: 'registerWhenStable:30000'
    })
  ],
  providers: [
    IzingaOrderManagementService,
    FirebaseService,
    StorageService,
    DatePipe,
    DecimalPipe
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
