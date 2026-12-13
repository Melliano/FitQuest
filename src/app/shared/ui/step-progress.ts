import { Component, computed, input } from '@angular/core';

/**
 * Where a step sits in a short flow: "Step 2 of 7" over a row of segments, the done ones filled.
 *
 *   <app-step-progress [step]="2" [total]="7" />
 */
@Component({
  selector: 'app-step-progress',
  templateUrl: './step-progress.html',
  styleUrl: './step-progress.scss',
})
export class StepProgress {
  /** 1-based. */
  readonly step = input.required<number>();
  readonly total = input.required<number>();

  protected readonly $label = computed(() => `Step ${this.step()} of ${this.total()}`);
  protected readonly $segments = computed(() =>
    Array.from({ length: this.total() }, (_, i) => ({ index: i, isDone: i < this.step() })),
  );
}
