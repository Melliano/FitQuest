import { Component, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { IonIcon, IonRouterLinkWithHref } from '@ionic/angular';
import { chevronForward } from 'ionicons/icons';
import type { LedgerRowVm } from './ledger.models';

/**
 * Lines of points in one card, each with a title, a why, and its points: where the points came
 * from, day by day, or what treats cost. A row with a `link` opens it, pushed on the current tab.
 *
 *   <app-ledger ariaLabel="Day by day" [rows]="vm.days" />
 */
@Component({
  selector: 'app-ledger',
  imports: [NgTemplateOutlet, RouterLink, IonRouterLinkWithHref, IonIcon],
  templateUrl: './ledger.html',
  styleUrl: './ledger.scss',
})
export class Ledger {
  readonly rows = input.required<readonly LedgerRowVm[]>();
  readonly ariaLabel = input.required<string>();

  protected readonly icons = { open: chevronForward } as const;
}
