import { aQuest, day, TODAY, weighIn } from '../../../../testing/builders/quest';
import { parseWeightRange, toProjectionVm, toWeightVm } from './weight.mappers';

// TODAY is Sat 12 Dec 2026. Losing about 0.5 kg a week since mid-October.
const LOSING = aQuest({
  weighIns: [
    weighIn('2026-10-17', 88),
    weighIn('2026-11-14', 86.4),
    weighIn('2026-11-21', 86),
    weighIn('2026-11-28', 85.4),
    weighIn('2026-12-05', 85),
    weighIn('2026-12-07', 84.8),
    weighIn('2026-12-12', 84.4),
  ],
});

describe('weight mappers', () => {
  it('shows the trend, the pace and a chart with the goal line', () => {
    const vm = toWeightVm(LOSING, '3m', TODAY);

    expect(vm.trend).toBe('84.6 kg');
    expect(vm.pace).toMatch(/^▼ 0\.\d kg a week \(last 4 weeks\)$/u);
    expect(vm.chart?.xLabels).toEqual(['17 Oct', '12 Dec']);
    expect(vm.chart?.goal?.label).toBe('Goal 80.0 kg');
    expect(vm.inputUnit).toBe('kg');
    expect(vm.lastInput).toBe(84.4);
  });

  it('shows what is lost, what is left and this week', () => {
    const vm = toWeightVm(LOSING, '4w', TODAY);

    expect(vm.stats).toEqual([
      { label: 'Lost so far', value: '3.4 kg', sub: 'since 17 Oct' },
      { label: 'To go', value: '4.6 kg', sub: 'to 80.0 kg' },
      { label: 'This week', value: '−0.4', sub: '2 weigh-ins' },
    ]);
    expect(vm.projection.head).toBe('If you keep this pace');
    expect(vm.projection.main).toMatch(/^80\.0 kg around /u);
  });

  it('shows pounds when chosen', () => {
    const data = aQuest({
      ...LOSING,
      settings: { ...LOSING.settings, units: { bodyWeight: 'lb', lifts: 'kg', distance: 'km' } },
    });

    const vm = toWeightVm(data, '3m', TODAY);

    expect(vm.trend).toBe('186.5 lb');
    expect(vm.inputUnit).toBe('lb');
    expect(vm.lastInput).toBe(186.1);
  });

  it('waits for weigh-ins before it projects', () => {
    const vm = toWeightVm(aQuest(), '3m', TODAY);

    expect(vm.trend).toBe('–');
    expect(vm.chart).toBeUndefined();
    expect(vm.projection.main).toBe('Not enough weigh-ins yet');
    expect(parseWeightRange('4w')).toBe('4w');
    expect(parseWeightRange('1y')).toBeUndefined();
  });

  it('compares the projected date with a target date', () => {
    const projection = {
      kind: 'on-the-way',
      date: TODAY,
      earliest: TODAY,
      latest: TODAY,
    } as const;

    const vm = toProjectionVm(projection, '80.0 kg', { by: 'date', date: day('2027-01-09') });

    expect(vm.sub).toBe(
      'Likely between 12 Dec and 12 Dec · about 4 weeks ahead of your 9 Jan target',
    );
    expect(
      toProjectionVm({ kind: 'reached' }, '80.0 kg', { by: 'pace', kgPerWeek: 0.5 }).main,
    ).toBe("You've reached 80.0 kg");
  });
});
