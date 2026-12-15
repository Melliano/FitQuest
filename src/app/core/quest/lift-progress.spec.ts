import { aLiftInProgress, aQuest, day, TODAY } from '../../../testing/builders/quest';
import {
  dropLiftProgress,
  keepLiftProgress,
  liftProgressDetail,
  liftProgressOn,
} from './lift-progress';

describe('lift progress', () => {
  it('keeps one lift in progress a day, replacing the one before', () => {
    const first = aLiftInProgress('2026-12-12', 1);
    const second = aLiftInProgress('2026-12-12', 2, 'back-biceps');

    const data = keepLiftProgress(keepLiftProgress(aQuest(), first, TODAY), second, TODAY);

    expect(data.liftsInProgress).toEqual([second]);
    expect(liftProgressOn(data, TODAY)).toBe(second);
    expect(liftProgressOn(data, TODAY, 'chest-triceps')).toBeUndefined();
  });

  it('keeps other days, but drops ones too old to complete', () => {
    const thursday = aLiftInProgress('2026-12-10');
    const old = aLiftInProgress('2026-12-01');
    const today = aLiftInProgress('2026-12-12');

    const data = keepLiftProgress(aQuest({ liftsInProgress: [old, thursday] }), today, TODAY);

    expect(data.liftsInProgress).toEqual([thursday, today]);
  });

  it('forgets the lift in progress on a day', () => {
    const thursday = aLiftInProgress('2026-12-10');
    const data = aQuest({ liftsInProgress: [thursday, aLiftInProgress('2026-12-12')] });

    expect(dropLiftProgress(data, TODAY).liftsInProgress).toEqual([thursday]);
    expect(liftProgressOn(data, day('2026-12-11'))).toBeUndefined();
  });

  it('says how many sets are ticked so far', () => {
    expect(liftProgressDetail(aLiftInProgress('2026-12-12', 2))).toBe(
      'In progress · 2 of 3 sets ticked',
    );
    expect(liftProgressDetail(aLiftInProgress('2026-12-12', 0))).toBe('In progress');
  });
});
