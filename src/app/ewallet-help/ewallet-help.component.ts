import { Component, OnInit, OnDestroy } from '@angular/core';
import { AnalyticsService } from '../service/analytics.service';

@Component({
  selector: 'app-ewallet-help',
  templateUrl: './ewallet-help.component.html',
  styleUrls: ['./ewallet-help.component.css']
})
export class EwalletHelpComponent implements OnInit, OnDestroy {

  constructor(private analyticsService: AnalyticsService) {}

  ngOnInit(): void {
    document.body.classList.add('driver');
    this.analyticsService.logScreenView('ewallet_help');
  }

  ngOnDestroy(): void {
    document.body.classList.remove('driver');
  }
}
