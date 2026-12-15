import { aQuest, aRun, aRunWeek, day, inImperial, TODAY } from '../../../../testing/builders/quest';
import {
  steppedDistance,
  toRunWeekVm,
  weekKm,
  withDistance,
  withDrafts,
  type RunDrafts,
} from './run-distances.mappers';

// Today is Saturday 12 December 2026. The default plan runs on Tuesday, Thursday and Saturday.
const THIS_WEEK = day('2026-12-07');
const NEXT_WEEK = day('2026-12-14');
const NONE: RunDrafts = new Map();

function weekVm(data = aQuest(), weekOf = THIS_WEEK, drafts = NONE) {
  return toRunWeekVm(data, drafts, weekOf, THIS_WEEK, TODAY);
}

describe('run distances mappers', () => {
  it("shows this week's runs, locking the ones gone or already run", () => {
    const data = aQuest({
      workouts: [aRun('2026-12-08', 5.2)],
      runWeeks: [aRunWeek('2026-12-07', 5, 6, 10)],
    });

    const week = weekVm(data);

    expect(week).toMatchObject({
      title: 'This week',
      dates: '7 Dec – 13 Dec',
      source: 'Set for this week',
      isOwn: true,
      total: '21 km',
      goalNote: 'Covers your weekly goal of 15 km',
      goalPercent: 100,
      canGoBack: false,
      canGoForward: true,
    });
    expect(week.rows.map((r) => [r.day, r.note, r.value, r.isLocked])).toEqual([
      ['Tue 8 Dec', 'Done · planned 5 km', '5.2 km', true],
      ['Thu 10 Dec', 'Not run', '6 km', true],
      ['Sat 12 Dec', 'Today', '10 km', false],
    ]);
  });

  it('copies the week before into a week left alone, and says so', () => {
    const data = aQuest({ runWeeks: [aRunWeek('2026-12-07', 5, 6, 10)] });

    expect(weekVm(data, NEXT_WEEK)).toMatchObject({
      title: 'Next week',
      source: 'Same as last week until you change it',
      isOwn: false,
      total: '21 km',
    });
    expect(weekVm(data, day('2026-12-28'))).toMatchObject({
      title: 'Week of 28 Dec',
      source: 'Same as the week of 7 Dec until you change it',
      canGoForward: true,
    });
    expect(weekVm(data, day('2027-01-11')).canGoForward).toBe(false);
  });

  it('says how far short of the weekly goal a week is, and that any run counts with none', () => {
    const week = weekVm(aQuest(), NEXT_WEEK, new Map([[NEXT_WEEK, [5, 0, 6]]]));

    expect(week).toMatchObject({
      total: '11 km',
      goalNote: '4 km short of your weekly goal of 15 km',
      isGoalCovered: false,
    });
    expect(week.rows[1]).toMatchObject({ value: 'Any', input: null, canShorten: false });
    expect(weekVm(aQuest()).source).toBe('No distances yet: any run counts');
  });

  it('applies the drafts, so the weeks after an edited one follow it', () => {
    const drafts: RunDrafts = new Map([[NEXT_WEEK, [6, 7, 12]]]);

    expect(weekKm(withDrafts(aQuest(), drafts), day('2026-12-21'))).toEqual([6, 7, 12]);
  });

  it('sets one run, typed in the unit shown', () => {
    const data = aQuest({ runWeeks: [aRunWeek('2026-12-07', 5, 6, 10)] });

    expect(withDistance(data, NEXT_WEEK, 1, 8.5)).toEqual([5, 8.5, 10]);
    expect(withDistance(inImperial(data), NEXT_WEEK, 0, 3.1)[0]).toBeCloseTo(4.99, 2);
    expect(withDistance(data, NEXT_WEEK, 2, -3)).toEqual([5, 6, 0]);
  });

  it('steps by half a km or mile, from "Any" straight to a first distance', () => {
    const data = aQuest();

    expect(steppedDistance(data, 6, 1)).toBe(6.5);
    expect(steppedDistance(data, 6.2, 1)).toBe(6.5);
    expect(steppedDistance(data, 6.2, -1)).toBe(6);
    expect(steppedDistance(data, 0.5, -1)).toBe(0);
    expect(steppedDistance(data, 0, 1)).toBe(5);
    expect(steppedDistance(inImperial(data), 0, 1)).toBe(3);
  });
});
