import { TestBed } from '@angular/core/testing';
import { DEFAULT_SETTINGS } from '@core/quest/defaults';
import { createQuestStoreMock, provideQuestStoreMock } from '@core/quest/quest.store.mock';
import {
  createHapticsServiceMock,
  provideHapticsServiceMock,
} from '@core/platform/haptics.service.mock';
import { createSoundServiceMock, provideSoundServiceMock } from '@core/platform/sound.service.mock';
import type { FeedbackSettings } from '@core/models/quest.models';
import { aQuest } from '../../../testing/builders/quest';
import { FEEDBACK } from './feedback';
import { FeedbackService } from './feedback.service';

describe('FeedbackService', () => {
  function setup(feedback: FeedbackSettings) {
    const store = createQuestStoreMock(aQuest({ settings: { ...DEFAULT_SETTINGS, feedback } }));
    const sound = createSoundServiceMock();
    const haptics = createHapticsServiceMock();
    TestBed.configureTestingModule({
      providers: [
        provideQuestStoreMock(store),
        provideSoundServiceMock(sound),
        provideHapticsServiceMock(haptics),
      ],
    });
    return { service: TestBed.inject(FeedbackService), sound, haptics };
  }

  it('plays the chime and taps for a mission done', () => {
    const { service, sound, haptics } = setup({ sounds: true, vibration: true });

    service.give('earn');

    expect(sound.play).toHaveBeenCalledWith(FEEDBACK.earn.sound);
    expect(haptics.tap).toHaveBeenCalledWith('medium');
  });

  it('stays quiet with sounds off, and still in the hand with vibration off', () => {
    const { service, sound, haptics } = setup({ sounds: false, vibration: false });

    service.give('celebrate');

    expect(sound.play).not.toHaveBeenCalled();
    expect(haptics.tap).not.toHaveBeenCalled();
  });

  it('gives each size of moment its own sound', () => {
    const sounds = Object.values(FEEDBACK).map((f) => JSON.stringify(f.sound));

    expect(new Set(sounds).size).toBe(sounds.length);
  });
});
