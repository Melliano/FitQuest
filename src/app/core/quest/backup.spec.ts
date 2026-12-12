import { aLift, aQuest, calories, TODAY } from '../../../testing/builders/quest';
import { parseBackup, toBackup } from './backup';

describe('backup', () => {
  it('names the file after the day it was made', () => {
    expect(toBackup(aQuest(), TODAY).fileName).toBe('fitquest-backup-2026-12-12.json');
  });

  it('reads its own backup back to the same data', () => {
    const data = aQuest({
      workouts: [aLift('2026-12-10')],
      calories: [calories('2026-12-11', 1480)],
    });

    expect(parseBackup(toBackup(data, TODAY).text)).toEqual(data);
  });

  it.each([
    ['text that is not JSON', 'hello'],
    ['JSON that is not a FitQuest backup', '{"version":1,"data":{"treats":"none"}}'],
    ['an empty file', ''],
  ])('rejects %s', (_, text) => {
    expect(parseBackup(text)).toBeUndefined();
  });
});
