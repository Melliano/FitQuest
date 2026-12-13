import type { HapticStrength } from '@core/platform/haptics.service';
import type { Tone } from '@core/platform/sound.service';

/**
 * The three sizes of "well done", plus taking one back (docs/architecture.md §5, "Feedback"):
 *
 * - `tick`: a lift set ticked, plan days swapped, a switch changed. Soft click, light tap.
 * - `earn`: a mission done or a past day logged. Two-note chime, firmer tap.
 * - `celebrate`: all 3 today, a goal, a milestone, a level, a new best, a treat. Rising chord and
 *   the iPhone's success buzz.
 * - `untick`: something taken back. A soft falling note, light tap.
 */
export type FeedbackMoment = 'tick' | 'earn' | 'celebrate' | 'untick';

export interface Feedback {
  readonly sound: readonly Tone[];
  readonly haptic: HapticStrength;
}

function note(
  hz: number,
  at: number,
  length: number,
  gain: number,
  wave: Tone['wave'] = 'sine',
): Tone {
  return { hz, at, length, gain, wave };
}

// E6 and B6 make the "ding"; C major, C6 to C7, the chord.
export const FEEDBACK: Readonly<Record<FeedbackMoment, Feedback>> = {
  tick: { sound: [note(1800, 0, 0.05, 0.08, 'triangle')], haptic: 'light' },
  earn: {
    sound: [
      note(1318.5, 0, 0.5, 0.18),
      note(1975.5, 0.09, 0.7, 0.14),
      note(3951, 0.09, 0.25, 0.03),
    ],
    haptic: 'medium',
  },
  celebrate: {
    sound: [1046.5, 1318.5, 1568, 2093].map((hz, i) => note(hz, i * 0.08, 0.9, 0.13)),
    haptic: 'success',
  },
  untick: {
    sound: [note(784, 0, 0.12, 0.09, 'triangle'), note(523, 0.07, 0.18, 0.08, 'triangle')],
    haptic: 'light',
  },
};
