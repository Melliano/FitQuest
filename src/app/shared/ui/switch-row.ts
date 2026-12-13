import { Component, input, output } from '@angular/core';
import { IonToggle } from '@ionic/angular';

/**
 * A setting that's on or off: a label, an optional line under it, and an iPhone-style switch.
 *
 *   <app-switch-row label="Sounds" note="A short chime…" [checked]="on" (checkedChange)="set($event)" />
 */
@Component({
  selector: 'app-switch-row',
  imports: [IonToggle],
  templateUrl: './switch-row.html',
  styleUrl: './switch-row.scss',
})
export class SwitchRow {
  readonly label = input.required<string>();
  readonly note = input('');
  readonly checked = input(false);
  readonly checkedChange = output<boolean>();

  protected change(event: CustomEvent<{ checked: boolean }>): void {
    this.checkedChange.emit(event.detail.checked);
  }
}
