import { toEntryId } from '@core/quest/defaults';
import { aQuest, inImperial } from '../../../../testing/builders/quest';
import { activityGroups } from './activity-choices.mappers';

describe('activityGroups', () => {
  it('groups every activity with what it earns', () => {
    const groups = activityGroups(aQuest());

    expect(groups.map((g) => g.title)).toEqual([
      'Lifting',
      'Cardio · points per distance',
      'Mind & body · points at a time',
    ]);
    expect(groups.flatMap((g) => g.choices.map((c) => [c.label, c.detail]))).toEqual([
      ['Chest & triceps', '+60'],
      ['Back & biceps', '+60'],
      ['Shoulders & legs', '+60'],
      ['Run', '+10 per km'],
      ['Walk', '+6 per km'],
      ['Cycle', '+3 per km'],
      ['Swim', '+40 per km'],
      ['Yoga', '+60 at 30 min'],
      ['Pilates', '+60 at 30 min'],
      ['Stretching', '+60 at 30 min'],
    ]);
  });

  it('shows points per mile in miles, and adds the person’s own activities', () => {
    const climbing = { id: toEntryId('climbing'), name: 'Climbing', targetMinutes: 60 };
    const groups = activityGroups(inImperial(aQuest({ activities: [climbing] })));

    expect(groups.at(1)?.choices.at(0)?.detail).toBe('+16 per mi');
    expect(groups.at(-1)).toMatchObject({
      title: 'Your own',
      choices: [{ id: 'climbing', label: 'Climbing', detail: '+60 at 60 min' }],
    });
  });
});
