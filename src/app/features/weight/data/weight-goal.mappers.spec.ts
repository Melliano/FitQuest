import { aQuest, day, TODAY, weighIn } from '../../../../testing/builders/quest';
import { paceOptions, toGoalPlanVm, toWeightGoal, toWeightGoalForm } from './weight-goal.mappers';

const LOSING = aQuest({
  weighIns: [
    weighIn('2026-11-14', 86.4),
    weighIn('2026-11-21', 86),
    weighIn('2026-11-28', 85.4),
    weighIn('2026-12-05', 85),
    weighIn('2026-12-12', 84.4),
  ],
});

describe('weight goal mappers', () => {
  it('starts the form from the saved goal', () => {
    expect(toWeightGoalForm(LOSING, TODAY)).toEqual({
      goal: 80,
      by: 'pace',
      date: '2027-03-06',
      kgPerWeek: 0.5,
    });
  });

  it('turns the form into a goal in kg, only with a date after today', () => {
    const form = { goal: 176, by: 'date', date: '2027-03-31', kgPerWeek: 0.5 } as const;

    expect(toWeightGoal(form, 'lb', TODAY)).toEqual({
      goalKg: 79.8,
      aim: { by: 'date', date: day('2027-03-31') },
    });
    expect(toWeightGoal({ ...form, date: '2026-12-01' }, 'lb', TODAY)).toBeUndefined();
    expect(toWeightGoal({ ...form, goal: null }, 'lb', TODAY)).toBeUndefined();
  });

  it('says what a pace means', () => {
    const plan = toGoalPlanVm(LOSING, { goal: 80, by: 'pace', date: '', kgPerWeek: 0.75 }, TODAY);

    expect(plan?.head).toBe('At 0.75 kg a week');
    expect(plan?.main).toMatch(/^80\.0 kg around /u);
    expect(plan?.sub).toBe(
      'Roughly 830 kcal a day below what you burn. Hard to keep up while lifting heavy.',
    );
  });

  it('says what a date needs and whether the trend keeps up', () => {
    const plan = toGoalPlanVm(
      LOSING,
      { goal: 80, by: 'date', date: '2027-03-31', kgPerWeek: 0.5 },
      TODAY,
    );

    expect(plan?.head).toBe('To reach 80.0 kg by 31 Mar');
    expect(plan?.main).toBe('About 0.3 kg a week');
    expect(plan?.sub).toMatch(
      /kcal a day below what you burn\. You're losing 0\.\d kg a week, so you're on track\.$/u,
    );
  });

  it('labels the paces in the person’s unit', () => {
    expect(paceOptions('kg').map((p) => p.label)).toEqual([
      '0.25 kg · Steady',
      '0.5 kg · Moderate',
      '0.75 kg · Faster',
    ]);
    expect(paceOptions('st')[1]?.label).toBe('1.1 lb · Moderate');
  });
});
