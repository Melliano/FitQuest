import { cheer } from '@core/feedback/cheers';
import type { IsoDate } from '@shared/models/iso-date.models';
import type { TodayVm } from './today.models';

/** Where today stands: which missions are done, the bonus, the level. Compared to spot a win. */
export interface TodayProgress {
  readonly day: IsoDate;
  readonly done: readonly string[];
  readonly isBonusEarned: boolean;
  readonly level: number;
}

/** What changed since Today last looked: missions done just now, and whether it's a big win. */
export interface TodayCelebration {
  readonly justDone: readonly string[];
  /** A big win, for confetti, the chord and its own line: today cleared, or a new level. */
  readonly win: string | undefined;
}

export const NO_CELEBRATION: TodayCelebration = { justDone: [], win: undefined };

export function toTodayProgress(vm: TodayVm, level: number, day: IsoDate): TodayProgress {
  return {
    day,
    done: vm.missions.filter((m) => m.isDone).map((m) => m.id),
    isBonusEarned: vm.bonus.isEarned,
    level,
  };
}

/**
 * The win between two looks at Today. Nothing on the first look (opening the app isn't a win) or
 * when the day has rolled over.
 */
export function celebrationBetween(
  before: TodayProgress | undefined,
  after: TodayProgress,
): TodayCelebration {
  if (before?.day !== after.day) {
    return NO_CELEBRATION;
  }
  const isDayWon = after.isBonusEarned && !before.isBonusEarned;
  const isLevelUp = after.level > before.level;
  return {
    justDone: after.done.filter((id) => !before.done.includes(id)),
    win: isLevelUp
      ? `Level ${after.level} reached!`
      : isDayWon
        ? cheer('day-won', after.level)
        : undefined,
  };
}

/** Today's screen with the missions done just now marked, so their rows celebrate. */
export function withCelebration(vm: TodayVm, celebration: TodayCelebration): TodayVm {
  if (celebration.justDone.length === 0) {
    return vm;
  }
  return {
    ...vm,
    missions: vm.missions.map((m) => ({ ...m, isJustDone: celebration.justDone.includes(m.id) })),
  };
}
