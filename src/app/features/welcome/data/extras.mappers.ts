import type { Reminder, ReminderSettings } from '@core/models/quest.models';
import { parseClockTime } from '@shared/util/clock-time';
import type { ReminderRowVm } from './welcome.models';

const REMINDERS: readonly Pick<ReminderRowVm, 'kind' | 'label' | 'detail'>[] = [
  { kind: 'weighIn', label: 'Weigh-in', detail: 'Every morning' },
  { kind: 'calories', label: 'Calories', detail: 'End of the day, to log your total' },
  { kind: 'liftDay', label: 'Lift day', detail: 'On lift days in your plan' },
];

export function toReminderRows(reminders: ReminderSettings): readonly ReminderRowVm[] {
  return REMINDERS.map((r) => ({ ...r, ...reminders[r.kind] }));
}

/** The reminders with one turned on or off. */
export function switchReminder(
  reminders: ReminderSettings,
  kind: keyof ReminderSettings,
  on: boolean,
): ReminderSettings {
  return { ...reminders, [kind]: { ...reminders[kind], on } };
}

/** The reminders with one at a new time, or as they were if the time can't be read. */
export function retimeReminder(
  reminders: ReminderSettings,
  kind: keyof ReminderSettings,
  value: string,
): ReminderSettings {
  const time = parseClockTime(value);
  if (time === undefined) {
    return reminders;
  }
  const changed: Reminder = { ...reminders[kind], time };
  return { ...reminders, [kind]: changed };
}
