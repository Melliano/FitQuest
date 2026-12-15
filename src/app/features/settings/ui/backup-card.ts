import { Component, output } from '@angular/core';
import { IonButton } from '@ionic/angular';
import { FilePickButton } from '@shared/ui/file-pick-button';

/** Back up all FitQuest data to a file, restore it from one, or delete it all and start again. */
@Component({
  selector: 'app-backup-card',
  imports: [IonButton, FilePickButton],
  templateUrl: './backup-card.html',
  styleUrl: './backup-card.scss',
})
export class BackupCard {
  readonly backup = output();
  readonly restore = output<File>();
  readonly startAgain = output();
}
