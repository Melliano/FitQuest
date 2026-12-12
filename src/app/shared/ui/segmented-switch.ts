import { Component, computed, input, output } from '@angular/core';

import { type SegmentOption } from './segmented-switch.models';

/**
 * A few options in a pill with one chosen, such as Daily / Weekly / Monthly / Milestones on Goals
 * or Easy / Steady / All out on Log. It doesn't keep its own state: it emits the chosen id and the
 * container passes it back in.
 *
 *   <app-segmented-switch ariaLabel="Goal period" [options]="periods" [value]="$period()"
 *     (valueChange)="$period.set($event)" />
 */
@Component({
  selector: 'app-segmented-switch',
  templateUrl: './segmented-switch.html',
  styleUrl: './segmented-switch.scss',
})
export class SegmentedSwitch {
  readonly options = input.required<readonly SegmentOption[]>();
  /** Names the group for screen readers, such as "Calendar view". */
  readonly ariaLabel = input.required<string>();
  readonly value = input.required<string>();

  readonly valueChange = output<string>();

  protected readonly $segments = computed(() =>
    this.options().map((option) => ({ ...option, isSelected: option.id === this.value() })),
  );

  protected choose(id: string): void {
    if (id !== this.value()) {
      this.valueChange.emit(id);
    }
  }
}
