import { Component, computed, input, output } from '@angular/core';
import type { SegmentOption } from './segmented-switch.models';

/**
 * Rounded chips that wrap onto more lines, with at most one chosen: presets such as
 * "3 lifts · 3 runs". Like SegmentedSwitch, it emits the id and the container passes it back.
 *
 *   <app-chip-group ariaLabel="Presets" [options]="presets" [value]="$preset()"
 *     (valueChange)="choose($event)" />
 */
@Component({
  selector: 'app-chip-group',
  templateUrl: './chip-group.html',
  styleUrl: './chip-group.scss',
})
export class ChipGroup {
  readonly options = input.required<readonly SegmentOption[]>();
  readonly ariaLabel = input.required<string>();
  /** The chosen id, or '' for none. */
  readonly value = input.required<string>();

  readonly valueChange = output<string>();

  protected readonly $chips = computed(() =>
    this.options().map((option) => ({ ...option, isSelected: option.id === this.value() })),
  );
}
