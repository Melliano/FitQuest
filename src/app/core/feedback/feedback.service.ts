import { inject, Injectable } from '@angular/core';
import { HapticsService } from '@core/platform/haptics.service';
import { SoundService } from '@core/platform/sound.service';
import { QuestStore } from '@core/quest/quest.store';
import { FEEDBACK, type FeedbackMoment } from './feedback';

/**
 * The sound and vibration for a moment, as far as Settings › Sounds and vibration allow. Containers
 * call it after the person does something; presentational components never do (§9).
 */
@Injectable({ providedIn: 'root' })
export class FeedbackService {
  private readonly store = inject(QuestStore);
  private readonly sound = inject(SoundService);
  private readonly haptics = inject(HapticsService);

  give(moment: FeedbackMoment): void {
    const { sounds, vibration } = this.store.$data().settings.feedback;
    const { sound, haptic } = FEEDBACK[moment];
    if (sounds) {
      this.sound.play(sound);
    }
    if (vibration) {
      this.haptics.tap(haptic);
    }
  }
}
