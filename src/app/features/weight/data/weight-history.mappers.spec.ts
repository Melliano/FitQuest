import { aQuest, calories, TODAY, weighIn } from '../../../../testing/builders/quest';
import { parseHistoryView, toWeightPeriodsVm } from './weight-history.mappers';

// TODAY is Sat 12 Dec 2026, so this week started Mon 7 Dec.
const MONDAYS = ['2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07'];
const DAYS = [0, 1, 2, 3, 4];

function dayOf(monday: string, offset: number): string {
  const date = new Date(`${monday}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

const DATA = aQuest({
  weighIns: [
    weighIn('2026-11-16', 86.4),
    weighIn('2026-11-23', 86),
    weighIn('2026-11-30', 86.2),
    weighIn('2026-12-07', 85.6),
    weighIn('2026-12-09', 85.4),
  ],
  // Weeks of 23 Nov and 7 Dec are within 1,750 on 5 days; 30 Nov is over every day.
  calories: [
    ...DAYS.map((d) => calories(dayOf(MONDAYS[1] ?? '', d), 1600)),
    ...DAYS.map((d) => calories(dayOf(MONDAYS[2] ?? '', d), 2100)),
    ...DAYS.map((d) => calories(dayOf(MONDAYS[3] ?? '', d), 1650)),
  ],
});

describe('weight history mappers', () => {
  it('lists each week, newest first, next to its calories', () => {
    const vm = toWeightPeriodsVm(DATA, TODAY, 'week');

    expect(
      vm.rows.map((r) => [r.label, r.weighIns, r.average, r.change, r.kcal, r.within]),
    ).toEqual([
      ['7 Dec', '2 weigh-ins', '85.5', '−0.7', '1,650', '5 of 5 within'],
      ['30 Nov', '1 weigh-in', '86.2', '+0.2', '2,100', '0 of 5 within'],
      ['23 Nov', '1 weigh-in', '86.0', '−0.4', '1,600', '5 of 5 within'],
      ['16 Nov', '1 weigh-in', '86.4', '–', '–', '0 of 0 within'],
    ]);
    expect(vm.rows[0]?.isCurrent).toBe(true);
    expect(vm.rows[1]?.isGain).toBe(true);
  });

  it('draws the changes oldest first, scaled to the biggest', () => {
    const vm = toWeightPeriodsVm(DATA, TODAY, 'week');

    expect(vm.heading).toBe('Change each week (kg)');
    expect(vm.averageChange).toBe('Avg −0.3');
    expect(vm.bars.map((b) => [b.value, b.height, b.isGain])).toEqual([
      ['−0.4', 57, false],
      ['+0.2', 29, true],
      ['−0.7', 100, false],
    ]);
  });

  it('compares weeks within the calorie goal with the others', () => {
    expect(toWeightPeriodsVm(DATA, TODAY, 'week').insight).toBe(
      'Weeks within 1,750 kcal on 5+ days: −0.5 kg on average. Other weeks: +0.2 kg.',
    );
  });

  it('has nothing to show before the first weigh-in', () => {
    const vm = toWeightPeriodsVm(aQuest(), TODAY, 'week');

    expect(vm.rows).toEqual([]);
    expect(vm.bars).toEqual([]);
    expect(vm.averageChange).toBeUndefined();
    expect(vm.insight).toBeUndefined();
  });

  it('groups by calendar month, all the way back', () => {
    const vm = toWeightPeriodsVm(DATA, TODAY, 'month');

    expect(vm.heading).toBe('Change each month (kg)');
    expect(vm.firstColumn).toBe('Month');
    expect(vm.rows.map((r) => [r.label, r.weighIns, r.average, r.change])).toEqual([
      ['December', '2 weigh-ins', '85.5', '−0.7'],
      ['November', '3 weigh-ins', '86.2', '–'],
    ]);
    expect(vm.rows[0]?.isCurrent).toBe(true);
    expect(vm.rows[1]).toMatchObject({
      month: '2026-11-01',
      openLabel: 'See each day in November',
    });
    expect(vm.insight).toBeUndefined();
  });

  it('reads the view from the switch', () => {
    expect(parseHistoryView('month')).toBe('month');
    expect(parseHistoryView('year')).toBeUndefined();
  });
});
