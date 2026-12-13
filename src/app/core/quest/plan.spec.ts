import type { WeekPlan } from '@core/models/quest.models';
import { aQuest, day } from '../../../testing/builders/quest';
import { changePlan, planOn, swapSessions } from './plan';

const PLAN: WeekPlan = {
  mon: 'chest-triceps',
  tue: 'run',
  wed: 'back-biceps',
  thu: 'run',
  fri: 'shoulders-legs',
  sat: 'run',
  sun: 'rest',
};

describe('swapSessions', () => {
  it("swaps two days' sessions and leaves the rest", () => {
    expect(swapSessions(PLAN, 'fri', 'sat')).toEqual({
      ...PLAN,
      fri: 'run',
      sat: 'shoulders-legs',
    });
  });

  it('leaves the plan as it was when a day is dropped on itself', () => {
    expect(swapSessions(PLAN, 'thu', 'thu')).toEqual(PLAN);
  });
});

describe('changePlan and planOn', () => {
  const swapped: WeekPlan = { ...PLAN, mon: 'run', tue: 'chest-triceps' };
  const today = day('2026-12-10');

  it('uses the new plan from today and the old one before', () => {
    const data = changePlan(
      aQuest({ settings: { ...aQuest().settings, plan: PLAN } }),
      swapped,
      today,
    );

    expect(planOn(data.settings, day('2026-12-09'))).toEqual(PLAN);
    expect(planOn(data.settings, today)).toEqual(swapped);
    expect(planOn(data.settings, day('2026-12-20'))).toEqual(swapped);
  });

  it('keeps the plan from before the first change when changed twice in a day', () => {
    const base = aQuest({ settings: { ...aQuest().settings, plan: PLAN } });
    const twice = changePlan(changePlan(base, swapped, today), { ...PLAN, sun: 'run' }, today);

    expect(twice.settings.pastPlans).toEqual([{ until: today, plan: PLAN }]);
    expect(twice.settings.plan.sun).toBe('run');
  });

  it('picks the right plan when there were several changes', () => {
    const base = aQuest({ settings: { ...aQuest().settings, plan: PLAN } });
    const later = changePlan(changePlan(base, swapped, today), PLAN, day('2026-12-14'));

    expect(planOn(later.settings, day('2026-12-01'))).toEqual(PLAN);
    expect(planOn(later.settings, day('2026-12-12'))).toEqual(swapped);
    expect(planOn(later.settings, day('2026-12-14'))).toEqual(PLAN);
  });

  it('changes nothing when the plan is the same', () => {
    const base = aQuest({ settings: { ...aQuest().settings, plan: PLAN } });

    expect(changePlan(base, { ...PLAN }, today)).toBe(base);
  });
});
