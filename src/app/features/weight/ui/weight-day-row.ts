import { NgTemplateOutlet } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { IonIcon } from '@ionic/angular';
import { chevronForward } from 'ionicons/icons';
import type { DayRowVm } from './weight-day-row.models';

/**
 * One day on History's Day view: its weigh-in, the change since the one before and the trend, or a
 * thin "no weigh-in" line. A day from the last week is a button that asks to fix it.
 */
@Component({
  selector: 'app-weight-day-row',
  imports: [IonIcon, NgTemplateOutlet],
  templateUrl: './weight-day-row.html',
  styleUrl: './weight-day-row.scss',
})
export class WeightDayRow {
  readonly day = input.required<DayRowVm>();

  readonly fix = output<DayRowVm>();

  protected readonly icons = { open: chevronForward } as const;
}
