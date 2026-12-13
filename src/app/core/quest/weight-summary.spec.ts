import { aQuest, TODAY, weighIn } from '../../../testing/builders/quest';
import { weightSummary } from './weight-summary';

describe('weightSummary', () => {
  it('waits for the first weigh-in', () => {
    expect(weightSummary(aQuest(), TODAY)).toBeUndefined();
  });

  it('gives the trend, pace and when the goal is likely', () => {
    const data = aQuest({
      weighIns: [
        weighIn('2026-11-14', 86.4),
        weighIn('2026-11-21', 86),
        weighIn('2026-11-28', 85.4),
        weighIn('2026-12-05', 85),
        weighIn('2026-12-12', 84.4),
      ],
    });

    const summary = weightSummary(data, TODAY);

    expect(summary?.trend).toBe('84.4 kg');
    expect(summary?.pace).toMatch(/^▼ 0\.\d kg a week$/u);
    expect(summary?.projection).toMatch(/^80\.0 kg by ~\d+ \w+$/u);
  });

  it('says when the goal is reached', () => {
    const data = aQuest({ weighIns: [weighIn('2026-12-12', 79.8)] });

    expect(weightSummary(data, TODAY)).toEqual({
      trend: '79.8 kg',
      pace: undefined,
      projection: 'Goal reached',
    });
  });
});
