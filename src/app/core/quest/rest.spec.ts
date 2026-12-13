import { aQuest, day } from '../../../testing/builders/quest';
import { isPlannedRest, toggleRestDay } from './rest';

describe('rest days', () => {
  const sunday = day('2026-12-13');
  const saturday = day('2026-12-12');

  it('knows which days the plan makes rest days', () => {
    expect(isPlannedRest(aQuest(), sunday)).toBe(true);
    expect(isPlannedRest(aQuest(), saturday)).toBe(false);
  });

  it('marks a planned rest day as rested, and takes the mark off again', () => {
    const marked = toggleRestDay(aQuest(), sunday);

    expect(marked.restDays).toEqual([sunday]);
    expect(toggleRestDay(marked, sunday).restDays).toEqual([]);
  });

  it('leaves a day that is not a rest day alone', () => {
    const data = aQuest();

    expect(toggleRestDay(data, saturday)).toBe(data);
  });
});
