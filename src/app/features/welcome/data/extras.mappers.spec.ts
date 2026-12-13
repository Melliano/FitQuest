import { emptyQuest } from '@core/quest/defaults';
import { retimeReminder, switchReminder, toReminderRows } from './extras.mappers';

describe('extras mappers', () => {
  const { reminders } = emptyQuest().settings;

  it('lists the reminders with their times', () => {
    expect(toReminderRows(reminders)).toEqual([
      { kind: 'weighIn', label: 'Weigh-in', detail: 'Every morning', on: true, time: '08:00' },
      {
        kind: 'calories',
        label: 'Calories',
        detail: 'End of the day, to log your total',
        on: true,
        time: '21:30',
      },
      {
        kind: 'liftDay',
        label: 'Lift day',
        detail: 'On lift days in your plan',
        on: false,
        time: '07:00',
      },
    ]);
  });

  it('turns one reminder on or off', () => {
    expect(switchReminder(reminders, 'liftDay', true).liftDay).toEqual({ on: true, time: '07:00' });
  });

  it('moves one reminder to a new time, ignoring times it can’t read', () => {
    expect(retimeReminder(reminders, 'calories', '22:00').calories).toEqual({
      on: true,
      time: '22:00',
    });
    expect(retimeReminder(reminders, 'calories', '10pm')).toBe(reminders);
  });
});
