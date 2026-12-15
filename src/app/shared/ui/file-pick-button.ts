import { Component, input, output } from '@angular/core';
import { IonButton } from '@ionic/angular';

/**
 * A button that opens the phone's file picker and hands over the file picked, such as a backup.
 *
 *   <app-file-pick-button label="Restore" accept="application/json,.json" (picked)="…" />
 */
@Component({
  selector: 'app-file-pick-button',
  imports: [IonButton],
  templateUrl: './file-pick-button.html',
  styleUrl: './file-pick-button.scss',
})
export class FilePickButton {
  readonly label = input.required<string>();
  /** File types the picker offers, as for `<input type="file" accept>`. */
  readonly accept = input('');
  readonly fill = input<'clear' | 'outline' | 'solid'>('clear');
  readonly expand = input<'block' | undefined>(undefined);

  readonly picked = output<File>();

  protected choose(input: HTMLInputElement): void {
    const file = input.files?.item(0);
    // Clear it so picking the same file again still fires `change`.
    input.value = '';
    if (file) {
      this.picked.emit(file);
    }
  }
}
