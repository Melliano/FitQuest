import { aQuest, aRun, TODAY } from '../../../testing/builders/quest';
import { toEntryId } from './defaults';
import { applyEntry } from './entries';
import { previewPoints } from './preview';

describe('previewPoints', () => {
  it('lists the run points and the first 5K milestone', () => {
    const before = aQuest();
    const after = applyEntry(
      before,
      { kind: 'cardio', activity: 'run', distanceKm: 5.2, durationSeconds: 1900, effort: 'steady' },
      TODAY,
      toEntryId('run'),
    );

    const preview = previewPoints(before, after, TODAY, TODAY);

    expect(
      preview.lines.map(({ label, points, isMilestone }) => ({ label, points, isMilestone })),
    ).toEqual([
      { label: 'Run day · 5.2 km', points: 52, isMilestone: false },
      { label: 'Run your first 5K', points: 250, isMilestone: true },
    ]);
    expect(preview.total).toBe(302);
  });

  it('earns only the extra km when a second run is added', () => {
    const before = aQuest({ workouts: [aRun('2026-12-12', 5.2)] });
    const after = applyEntry(
      before,
      { kind: 'cardio', activity: 'run', distanceKm: 2, durationSeconds: 700, effort: 'easy' },
      TODAY,
      toEntryId('run-2'),
    );

    expect(previewPoints(before, after, TODAY, TODAY).total).toBe(20);
  });

  it('earns nothing for a walk', () => {
    const before = aQuest();
    const after = applyEntry(
      before,
      { kind: 'cardio', activity: 'walk', distanceKm: 3, durationSeconds: 2400, effort: 'easy' },
      TODAY,
      toEntryId('walk'),
    );

    expect(previewPoints(before, after, TODAY, TODAY)).toEqual({ lines: [], total: 0 });
  });
});
