import { Component, computed, input, output } from '@angular/core';
import type { SegmentOption } from '@shared/ui/segmented-switch.models';

/**
 * Buttons that can each be on or off, such as the plan days an exercise belongs to. It keeps no
 * state: it emits the id tapped and the container works out the new selection.
 */
@Component({
  selector: 'app-choice-chips',
  templateUrl: './choice-chips.html',
  styleUrl: './choice-chips.scss',
})
export class ChoiceChips {
  readonly options = input.required<readonly SegmentOption[]>();
  readonly selected = input.required<readonly string[]>();
  /** Names the group for screen readers. */
  readonly ariaLabel = input.required<string>();

  readonly choose = output<string>();

  protected readonly $chips = computed(() =>
    this.options().map((option) => ({ ...option, isOn: this.selected().includes(option.id) })),
  );
}
