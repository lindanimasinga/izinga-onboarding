import { Component, OnInit, OnDestroy } from '@angular/core';
import { AnalyticsService } from '../service/analytics.service';

@Component({
  selector: 'app-ewallet-help',
  templateUrl: './ewallet-help.component.html',
  styleUrls: ['./ewallet-help.component.css']
})
export class EwalletHelpComponent implements OnInit, OnDestroy {

  /**
   * EWALLET-HELP-01: ATM fee wording pending Lindani's confirmation of
   * eWallet Pro sponsored-withdrawal option. iZinga uses FNB eWallet Pro
   * (Enterprise CSV upload) which allows the sender to sponsor 0, 1 or 2
   * ATM withdrawals per payment. The current wording ("Your first withdrawal
   * per payment received is free. After that, R12 per ATM withdrawal.") is
   * sourced from the standard eWallet eXtra T&Cs and may not reflect the
   * actual option iZinga has selected.
   * UPDATE THIS CONSTANT once Lindani confirms the sponsored-withdrawal option.
   */
  readonly atmCostNote: string =
    'Your first withdrawal per payment received is free. After that, R12 per ATM withdrawal.';

  constructor(private analyticsService: AnalyticsService) {}

  ngOnInit(): void {
    document.body.classList.add('driver');
    this.analyticsService.logScreenView('ewallet_help');
  }

  ngOnDestroy(): void {
    document.body.classList.remove('driver');
  }
}
