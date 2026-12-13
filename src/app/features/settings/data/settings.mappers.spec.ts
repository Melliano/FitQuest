import { aQuest, day } from '../../../../testing/builders/quest';
import { changeUnit, parseTheme, toSettingsVm } from './settings.mappers';

describe('settings mappers', () => {
  it('shows the units with an example in each', () => {
    const vm = toSettingsVm(aQuest());

    expect(vm).toMatchObject({ bodyWeight: 'kg', lifts: 'kg', distance: 'km', theme: 'system' });
    expect(vm.example).toBe('Example: 84.6 kg · bench 72.5 kg · 5.2 km run.');
  });

  it('shows the example in the chosen units', () => {
    const data = aQuest({
      settings: { ...aQuest().settings, units: { bodyWeight: 'st', lifts: 'lb', distance: 'mi' } },
    });

    expect(toSettingsVm(data).example).toBe('Example: 13 st 4.5 lb · bench 160 lb · 3.2 mi run.');
  });

  it('links to the goals, plan, treats and lifts', () => {
    const data = aQuest({
      settings: { ...aQuest().settings, weightGoalAim: { by: 'date', date: day('2027-03-31') } },
    });

    expect(toSettingsVm(data).links.map((l) => [l.label, l.value, l.link])).toEqual([
      ['Weight goal', '80.0 kg by 31 Mar', '/settings/weight-goal'],
      ['Weekly plan', '3 lifts · 3 runs · 1 rest', '/today'],
      ['Treats and prices', '5 treats', '/settings/rewards'],
      ['My lifts', '12 exercises', '/settings/lifts'],
    ]);
  });

  it('changes one unit and ignores ids it doesn’t know', () => {
    const units = aQuest().settings.units;

    expect(changeUnit(units, 'lifts', 'lb')).toEqual({ ...units, lifts: 'lb' });
    expect(changeUnit(units, 'distance', 'st')).toBe(units);
    expect(parseTheme('dark')).toBe('dark');
    expect(parseTheme('blue')).toBeUndefined();
  });
});
