import { aQuest, day, TODAY, weighIn } from '../../../../testing/builders/quest';
import { toWeightDaysVm } from './weight-days.mappers';

// TODAY is Sat 12 Dec 2026.
const DATA = aQuest({
  weighIns: [
    weighIn('2026-11-30', 85.6),
    weighIn('2026-12-07', 85.0),
    weighIn('2026-12-09', 85.4),
    weighIn('2026-12-12', 84.6),
  ],
});

describe('weight days mapper', () => {
  it('lists each day of the month up to today, grouped by week, newest first', () => {
    const vm = toWeightDaysVm(DATA, TODAY, day('2026-12-01'));

    expect(vm.title).toBe('December 2026');
    expect(vm.weeks.map((w) => [w.title, w.meta])).toEqual([
      ['This week', '3 of 6 days · avg 85.0'],
      ['Week of 30 Nov', '1 of 7 days · avg 85.6'],
    ]);
    const [today, friday] = vm.weeks[0]?.days ?? [];
    expect(today).toMatchObject({
      weekday: 'Today',
      date: '12 Dec',
      weight: '84.6',
      change: '−0.8',
      isGain: false,
      trend: 'trend 85.0',
      unit: 'kg',
      canFix: true,
      input: 84.6,
      label: 'Saturday 12 December, 84.6 kg, down 0.8, tap to fix',
    });
    expect(friday).toMatchObject({ weekday: 'Fri', weight: undefined });
    expect(friday?.label).toBe('Friday 11 December, no weigh-in');
  });

  it('sums up the month and charts its weigh-ins', () => {
    const vm = toWeightDaysVm(DATA, TODAY, day('2026-12-01'));

    expect(vm.stats.map((s) => [s.label, s.value, s.sub])).toEqual([
      ['Days', '3/12', 'weighed in'],
      ['Average', '85.0', 'kg'],
      ['Lightest', '84.6', 'Sat 12 Dec'],
      ['Heaviest', '85.4', 'Wed 9 Dec'],
    ]);
    expect(vm.chart?.label).toBe('Weigh-ins in December 2026');
    expect(vm.chart?.dots).toHaveLength(3);
  });

  it('lets only the last 7 days be fixed', () => {
    const vm = toWeightDaysVm(DATA, TODAY, day('2026-12-01'));
    const fixable = vm.weeks.flatMap((w) => w.days).filter((d) => d.canFix);

    expect(fixable.map((d) => d.date)).toEqual(['12 Dec', '9 Dec', '7 Dec']);
    expect(toWeightDaysVm(DATA, TODAY, day('2026-11-01')).weeks[0]?.days[0]?.canFix).toBe(false);
  });

  it('steps between months from the first weigh-in to this one', () => {
    const december = toWeightDaysVm(DATA, TODAY, day('2026-12-01'));
    const november = toWeightDaysVm(DATA, TODAY, day('2026-11-01'));

    expect(december.previous).toBe(day('2026-11-01'));
    expect(december.next).toBeUndefined();
    expect(november.previous).toBeUndefined();
    expect(november.next).toBe(day('2026-12-01'));
    expect(november.chart).toBeUndefined();
  });

  it('shows pounds when that is the chosen unit', () => {
    const data = aQuest({
      ...DATA,
      settings: { ...DATA.settings, units: { ...DATA.settings.units, bodyWeight: 'lb' } },
    });

    const vm = toWeightDaysVm(data, TODAY, day('2026-12-01'));

    expect(vm.weeks[0]?.days[0]).toMatchObject({ weight: '186.5', unit: 'lb' });
  });
});
