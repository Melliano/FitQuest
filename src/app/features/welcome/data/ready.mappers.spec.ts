import { emptyQuest, toEntryId } from '@core/quest/defaults';
import { day } from '../../../../testing/builders/quest';
import { presetPlan } from './plan.mappers';
import { toReadyRows } from './ready.mappers';
import { startDraft } from './welcome.mappers';
import type { OnboardingDraft } from './welcome.models';

describe('ready mappers', () => {
  const { exercises, treats } = emptyQuest();
  const draft: OnboardingDraft = {
    ...startDraft(emptyQuest()),
    weights: { currentKg: 92.4, goalKg: 85 },
  };

  it('sums up every answer', () => {
    expect(toReadyRows(draft, exercises, treats).map((r) => [r.id, r.label, r.value])).toEqual([
      ['', 'Weight', '92.4 kg → 85.0 kg · 0.5 kg a week'],
      ['calories', 'Calories', '1,750 kcal a day'],
      ['enjoy', 'Steps', '10,000 a day'],
      ['plan', 'Week', '3 lifts · 3 runs · 1 rest'],
      ['lifts', 'Lifts', '12 exercises on 3 days'],
      ['treats', 'Treats', '5 treats, from 800 pts'],
    ]);
  });

  it('counts only what was kept, and a goal date', () => {
    const changed: OnboardingDraft = {
      ...draft,
      weightGoalAim: { by: 'date', date: day('2027-03-26') },
      exerciseIds: [toEntryId('exercise-bench-press')],
      treatIds: [toEntryId('treat-spa')],
    };

    const values = toReadyRows(changed, exercises, treats).map((r) => r.value);

    expect(values).toContain('92.4 kg → 85.0 kg · by 26 Mar');
    expect(values).toContain('1 exercise on 3 days');
    expect(values).toContain('1 treat, from 12,000 pts');
  });

  it('says what’s missing', () => {
    const empty: OnboardingDraft = {
      ...draft,
      weights: undefined,
      plan: presetPlan('runs-only') ?? draft.plan,
      treatIds: [],
      steps: { on: false, target: 10000 },
    };

    const rows = toReadyRows(empty, exercises, treats);

    expect(rows[0]).toMatchObject({ value: 'Not set yet', tone: 'muted' });
    expect(rows[2]).toMatchObject({ value: 'Off', tone: 'muted' });
    expect(rows[4]?.value).toBe('No lift days');
    expect(rows[5]?.value).toBe('None yet');
  });
});
