import { aQuest, planDay } from '../../../testing/builders/quest';
import { activityInfo, addActivity, dayLabel, dayTag, findActivity } from './activities';
import { toEntryId } from './defaults';

describe('activities', () => {
  const spin = toEntryId('spin');
  const withSpin = addActivity(aQuest(), { name: 'Spin class ', targetMinutes: 45 }, spin);

  it('adds an activity of their own, timed, with its target', () => {
    expect(activityInfo(withSpin, spin)).toMatchObject({
      kind: 'timed',
      name: 'Spin class',
      targetMinutes: 45,
    });
  });

  it('names a day by its sessions, or rest', () => {
    expect(dayLabel(withSpin, planDay('run', 'yoga'))).toBe('Run + Yoga');
    expect(dayLabel(withSpin, planDay())).toBe('Rest');
    expect(dayTag(withSpin, planDay('run', spin, 'yoga'))).toBe('Run\n+ 2 more');
  });

  it('finds an activity by id, built in or their own', () => {
    expect(findActivity(withSpin, 'yoga')).toBe('yoga');
    expect(findActivity(withSpin, 'spin')).toBe(spin);
    expect(findActivity(withSpin, 'curling')).toBe(undefined);
  });
});
