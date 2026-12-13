import { DEFAULT_SETTINGS } from '@core/quest/defaults';
import { TODAY } from '../../../../testing/builders/quest';
import { toPlanEditorDays } from './plan-editor.mappers';

describe('toPlanEditorDays', () => {
  it('lists the week from Monday with full session names and marks today', () => {
    const days = toPlanEditorDays(DEFAULT_SETTINGS.plan, TODAY);

    expect(days.map((d) => `${d.day}: ${d.session}`)).toEqual([
      'Monday: Chest & triceps',
      'Tuesday: Run',
      'Wednesday: Back & biceps',
      'Thursday: Run',
      'Friday: Shoulders & legs',
      'Saturday: Run',
      'Sunday: Rest',
    ]);
    expect(days.filter((d) => d.isToday).map((d) => d.weekday)).toEqual(['sat']);
  });
});
