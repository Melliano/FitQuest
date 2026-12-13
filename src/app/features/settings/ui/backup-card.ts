import { Component, output } from '@angular/core';
import { IonButton } from '@ionic/angular';

/** Back up all FitQuest data to a file, restore it from one, or delete it all and start again. */
@Component({
  selector: 'app-backup-card',
  imports: [IonButton],
  templateUrl: './backup-card.html',
  styleUrl: './backup-card.scss',
})
export class BackupCard {
  readonly backup = output();
  readonly restore = output<File>();
  readonly startAgain = output();

  protected picked(input: HTMLInputElement): void {
    const file = input.files?.item(0);
    // Clear it so picking the same file again still fires `change`.
    input.value = '';
    if (file) {
      this.restore.emit(file);
    }
  }
}
