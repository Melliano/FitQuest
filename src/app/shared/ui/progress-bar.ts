import { Component, computed, input } from '@angular/core';
import type { ProgressTone } from './progress-bar.models';

/**
 * A thin rounded bar, filled from the left. Green for training and progress, orange for calorie
 * goals and treats still out of reach.
 *
 *   <app-progress-bar label="Level 7" [percent]="82" size="lg" />
 */
@Component({
  selector: 'app-progress-bar',
  templateUrl: './progress-bar.html',
  styleUrl: './progress-bar.scss',
})
export class ProgressBar {
  /** 0–100. */
  readonly percent = input.required<number>();
  /** What the bar measures, for screen readers. */
  readonly label = input.required<string>();
  readonly tone = input<ProgressTone>('quest');
  readonly size = input<'sm' | 'lg'>('sm');

  protected readonly $width = computed(() => `${Math.max(0, Math.min(100, this.percent()))}%`);
}
