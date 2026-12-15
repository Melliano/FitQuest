import { aQuest, aRunWeek, day } from '../../../testing/builders/quest';
import { changePlan, swapSessions } from './plan';
import { plannedKmOn, plannedRunWeek, runDaysIn, setRunWeek } from './run-plan';

// The default plan runs on Tuesday, Thursday and Saturday. The week of 7 December 2026.
const WEEK = day('2026-12-07');

describe('run plan', () => {
  it("finds the week's run days in order", () => {
    expect(runDaysIn(aQuest(), WEEK)).toEqual([
      day('2026-12-08'),
      day('2026-12-10'),
      day('2026-12-12'),
    ]);
  });

  it('gives each run day its distance, in order', () => {
    const data = aQuest({ runWeeks: [aRunWeek('2026-12-07', 5, 6, 10)] });

    expect(plannedKmOn(data, day('2026-12-08'))).toBe(5);
    expect(plannedKmOn(data, day('2026-12-10'))).toBe(6);
    expect(plannedKmOn(data, day('2026-12-12'))).toBe(10);
  });

  it('has no distance on a day that is not a run day, or set to any distance', () => {
    const data = aQuest({ runWeeks: [aRunWeek('2026-12-07', 0, 6)] });

    expect(plannedKmOn(data, day('2026-12-07'))).toBeUndefined();
    expect(plannedKmOn(data, day('2026-12-08'))).toBeUndefined();
    expect(plannedKmOn(data, day('2026-12-12'))).toBeUndefined();
  });

  it('has no distances before any are planned', () => {
    expect(plannedKmOn(aQuest(), day('2026-12-08'))).toBeUndefined();
    expect(plannedRunWeek(aQuest(), WEEK)).toBeUndefined();
  });

  it('copies the latest earlier week into a week left alone', () => {
    const data = aQuest({
      runWeeks: [aRunWeek('2026-11-30', 4, 4, 8), aRunWeek('2026-12-07', 5, 6, 10)],
    });

    expect(plannedRunWeek(data, day('2026-12-21'))).toEqual(aRunWeek('2026-12-07', 5, 6, 10));
    expect(plannedKmOn(data, day('2026-12-26'))).toBe(10);
    expect(plannedKmOn(data, day('2026-12-05'))).toBe(8);
  });

  it('keeps a distance with its run when the run moves to another day', () => {
    const planned = aQuest({ runWeeks: [aRunWeek('2026-12-07', 5, 6, 10)] });
    const moved = changePlan(
      planned,
      swapSessions(planned.settings.plan, 'thu', 'fri'),
      day('2026-12-09'),
    );

    expect(plannedKmOn(moved, day('2026-12-11'))).toBe(6);
    expect(plannedKmOn(moved, day('2026-12-10'))).toBeUndefined();
  });

  it('sets a week, keeping the weeks in order and replacing one set before', () => {
    const data = aQuest({
      runWeeks: [aRunWeek('2026-11-30', 4, 4, 8), aRunWeek('2026-12-14', 6, 6, 12)],
    });

    const once = setRunWeek(data, WEEK, [5, 6, 10]);
    const twice = setRunWeek(once, WEEK, [5, 6.5, 11]);

    expect(twice.runWeeks).toEqual([
      aRunWeek('2026-11-30', 4, 4, 8),
      aRunWeek('2026-12-07', 5, 6.5, 11),
      aRunWeek('2026-12-14', 6, 6, 12),
    ]);
  });
});
