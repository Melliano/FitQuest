import { Component, input, output } from '@angular/core';
import { IonBackButton, IonButton, IonButtons, IonToolbar } from '@ionic/angular';
import { StepProgress } from './step-progress';

/**
 * The top of one step in a flow such as onboarding: Back to the step before (none on the first),
 * an optional Skip, the progress, the step's title and a line on what it's for.
 *
 *   <app-step-header [step]="2" [total]="7" title="How fast?" intro="…" backHref="/welcome"
 *     skipLabel="Skip" (skip)="…" />
 */
@Component({
  selector: 'app-step-header',
  imports: [IonToolbar, IonButtons, IonBackButton, IonButton, StepProgress],
  templateUrl: './step-header.html',
  styleUrl: './step-header.scss',
})
export class StepHeader {
  readonly step = input.required<number>();
  readonly total = input.required<number>();
  readonly title = input.required<string>();
  readonly intro = input.required<string>();
  /** Where Back goes when there's no history, such as after a reload. Leave out on the first step. */
  readonly backHref = input<string>();
  /** Shows a Skip button with this text. */
  readonly skipLabel = input<string>();

  readonly skip = output();
}
