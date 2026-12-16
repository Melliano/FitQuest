import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { createToastServiceMock, provideToastServiceMock } from '@core/error/toast.service.mock';
import {
  createFeedbackServiceMock,
  provideFeedbackServiceMock,
} from '@core/feedback/feedback.service.mock';
import { createQuestStoreMock, provideQuestStoreMock } from '@core/quest/quest.store.mock';
import { aLiftInProgress, aQuest, aRunWeek } from '../../../testing/builders/quest';
import { toEntryId } from '@core/quest/defaults';
import { addExercise as addToList } from '@core/quest/exercises';
import { getButton, getByText, typeInto } from '../../../testing/dom';
import { LogPage } from './log.page';

/** The exercise picker sheet, which opens outside the page. */
function openPicker(): HTMLElement {
  const picker = [...document.querySelectorAll<HTMLElement>('app-exercise-picker')].at(-1);
  if (!picker) {
    throw new Error('The exercise picker is not open.');
  }
  return picker;
}

describe('LogPage', () => {
  async function setup(activity?: string, day?: string, data = aQuest()) {
    const store = createQuestStoreMock(data);
    store.preview.mockReturnValue({
      lines: [{ id: 'daily-session', label: 'Chest & triceps', points: 60, isMilestone: false }],
      total: 60,
    });
    store.log.mockReturnValue({ lines: [], total: 60 });
    const toasts = createToastServiceMock();
    const feedback = createFeedbackServiceMock();
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        provideQuestStoreMock(store),
        provideToastServiceMock(toasts),
        provideFeedbackServiceMock(feedback),
      ],
    });
    const fixture = TestBed.createComponent(LogPage);
    if (activity !== undefined) {
      fixture.componentRef.setInput('activity', activity);
    }
    if (day !== undefined) {
      fixture.componentRef.setInput('day', day);
    }
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    await fixture.whenStable();
    return {
      fixture,
      element: fixture.nativeElement as HTMLElement,
      store,
      toasts,
      feedback,
      navigate,
    };
  }

  it('asks for details before it can preview a run', async () => {
    const { element } = await setup();

    expect(getByText(element, 'Fill in the details to see the points it earns.')).toBeTruthy();
  });

  it('previews the points for a lift as soon as it is picked', async () => {
    const { fixture, element, store } = await setup();

    getButton(element, 'Chest & triceps').click();
    await fixture.whenStable();

    expect(store.preview).toHaveBeenLastCalledWith(
      {
        kind: 'lift',
        session: 'chest-triceps',
        effort: 'steady',
        sets: [],
      },
      '2026-12-12',
    );
    expect(getByText(element, '+60 pts')).toBeTruthy();
  });

  it('saves the mission, says what it earned and goes back to Today', async () => {
    const { fixture, element, store, toasts, navigate, feedback } = await setup();
    getButton(element, 'Chest & triceps').click();
    await fixture.whenStable();

    getButton(element, 'Complete mission').click();
    await fixture.whenStable();

    expect(store.log).toHaveBeenCalledExactlyOnceWith(
      { kind: 'lift', session: 'chest-triceps', effort: 'steady', sets: [] },
      '2026-12-12',
    );
    expect(toasts.show).toHaveBeenCalledWith('Strong work. · +60 pts', 'success');
    expect(feedback.give).toHaveBeenCalledExactlyOnceWith('earn');
    expect(navigate).toHaveBeenCalledWith('/today');
  });

  it('lists the day’s exercises when a lift is picked', async () => {
    const { fixture, element } = await setup();

    getButton(element, 'Back & biceps').click();
    await fixture.whenStable();

    const names = [...element.querySelectorAll('app-exercise-card h3')].map((h) =>
      h.textContent.trim(),
    );
    expect(names).toEqual(['Deadlift', 'Lat pulldown', 'Barbell row', 'Bicep curl']);
  });

  it('adds a common exercise for the day’s muscles to the list and the log', async () => {
    const { fixture, element, store } = await setup();
    store.addExercise.mockImplementation((draft) => {
      const id = toEntryId('new-face-pull');
      store.$data.update((data) => addToList(data, draft, id));
      return id;
    });
    getButton(element, 'Back & biceps').click();
    await fixture.whenStable();

    getButton(element, '+ Add an exercise').click();
    await fixture.whenStable();
    const picker = openPicker();
    expect(picker.textContent).not.toContain('Incline bench press');
    getByText(picker, 'Face pull').click();
    await fixture.whenStable();

    expect(store.addExercise).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ name: 'Face pull', sessions: ['back-biceps'] }),
    );
    expect(getByText(element, 'Face pull').closest('app-exercise-card')).toBeTruthy();
  });

  it('creates a new exercise for the day’s muscles and logs it', async () => {
    const { fixture, element, store } = await setup();
    store.addExercise.mockImplementation((draft) => {
      const id = toEntryId('new-hip-thrust');
      store.$data.update((data) => addToList(data, draft, id));
      return id;
    });
    getButton(element, 'Shoulders & legs').click();
    await fixture.whenStable();

    getButton(element, '+ Add an exercise').click();
    await fixture.whenStable();
    const picker = openPicker();
    getButton(picker, '+ Create new').click();
    await fixture.whenStable();
    typeInto(picker, 'Hip thrust');
    await fixture.whenStable();
    getButton(picker, 'Add').click();
    await fixture.whenStable();

    expect(store.addExercise).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        name: 'Hip thrust',
        sessions: ['shoulders-legs'],
        equipment: 'barbell',
      }),
    );
    expect(getByText(element, 'Hip thrust').closest('app-exercise-card')).toBeTruthy();
  });

  it('clicks as a set is ticked and drops a note when it is unticked', async () => {
    const { fixture, element, feedback } = await setup();
    getButton(element, 'Chest & triceps').click();
    await fixture.whenStable();
    const bench = element.querySelector<HTMLElement>('[aria-label="Bench press"]');
    if (!bench) {
      throw new Error('No bench press card');
    }

    getButton(bench, '✓').click();
    await fixture.whenStable();
    getButton(bench, '✓').click();
    await fixture.whenStable();

    expect(feedback.give.mock.calls).toEqual([['tick'], ['untick']]);
  });

  it('saves the ticked sets with the lift', async () => {
    const { fixture, element, store } = await setup();
    getButton(element, 'Chest & triceps').click();
    await fixture.whenStable();
    const bench = element.querySelector<HTMLElement>('[aria-label="Bench press"]');
    const weight = bench?.querySelector<HTMLInputElement>('input[aria-label="Set 1 kg"]');
    if (!bench || !weight) {
      throw new Error('No bench press card');
    }

    weight.value = '70';
    weight.dispatchEvent(new Event('change'));
    getButton(bench, '✓').click();
    await fixture.whenStable();
    getButton(element, 'Complete mission').click();
    await fixture.whenStable();

    expect(store.log).toHaveBeenCalledExactlyOnceWith(
      {
        kind: 'lift',
        session: 'chest-triceps',
        effort: 'steady',
        sets: [{ exerciseId: 'exercise-bench-press', kg: 70, reps: 8 }],
      },
      '2026-12-12',
    );
  });

  it('logs a session for a day missed earlier in the week', async () => {
    const { fixture, element, store, toasts } = await setup();

    element.querySelector<HTMLElement>('button[aria-label="Thursday 10 December, run"]')?.click();
    await fixture.whenStable();
    expect(getByText(element, 'Logging for Thu 10 Dec')).toBeTruthy();
    getButton(element, 'Chest & triceps').click();
    await fixture.whenStable();
    getButton(element, 'Save to Thu 10 Dec').click();
    await fixture.whenStable();

    expect(store.log).toHaveBeenCalledExactlyOnceWith(
      { kind: 'lift', session: 'chest-triceps', effort: 'steady', sets: [] },
      '2026-12-10',
    );
    expect(toasts.show).toHaveBeenCalledWith('Saved to Thu 10 Dec · +60 pts', 'success');
  });

  it.each([
    { activity: 'calories', label: 'Calories', field: 'kcal' },
    { activity: 'weigh-in', label: 'Weigh-in', field: 'weight' },
    { activity: 'steps', label: 'Steps', field: 'steps' },
    { activity: 'swim', label: 'Swim', field: 'distance' },
  ])('opens on $label when a mission sends ?activity=$activity', async (c) => {
    const { element } = await setup(c.activity);

    expect(getButton(element, c.label).getAttribute('aria-pressed')).toBe('true');
    expect(element.querySelector(`ion-input[formcontrolname="${c.field}"]`)).toBeTruthy();
  });

  it("opens on a mission's lift session with that session's exercises", async () => {
    const { element } = await setup('back-biceps');

    expect(getButton(element, 'Back & biceps').getAttribute('aria-pressed')).toBe('true');
    const names = [...element.querySelectorAll('app-exercise-card h3')].map((h) =>
      h.textContent.trim(),
    );
    expect(names).toEqual(['Deadlift', 'Lat pulldown', 'Barbell row', 'Bicep curl']);
  });

  it('logs yoga by its minutes, filled in with the target time', async () => {
    const { fixture, element, store } = await setup('yoga');

    expect(getButton(element, 'Yoga').getAttribute('aria-pressed')).toBe('true');
    expect(getByText(element, 'Earns +60 at 30 min')).toBeTruthy();
    getButton(element, 'Complete mission').click();
    await fixture.whenStable();

    expect(store.log).toHaveBeenCalledWith(
      { kind: 'timed', activity: 'yoga', minutes: 30, effort: 'steady' },
      '2026-12-12',
    );
  });

  it("lists the person's own activities to log", async () => {
    const spin = toEntryId('activity-spin');
    const data = aQuest({ activities: [{ id: spin, name: 'Spin class', targetMinutes: 45 }] });
    const { fixture, element, store } = await setup('activity-spin', undefined, data);

    expect(getButton(element, 'Spin class').getAttribute('aria-pressed')).toBe('true');
    getButton(element, 'Complete mission').click();
    await fixture.whenStable();

    expect(store.log).toHaveBeenCalledWith(
      { kind: 'timed', activity: spin, minutes: 45, effort: 'steady' },
      '2026-12-12',
    );
  });

  it('opens on Run for an activity it does not know', async () => {
    const { element } = await setup('sky-diving');

    expect(getButton(element, 'Run').getAttribute('aria-pressed')).toBe('true');
  });

  it('opens on the day a mission on Today asks for, ready to save to it', async () => {
    const { fixture, element, store } = await setup('chest-triceps', '2026-12-10');

    getButton(element, 'Save to Thu 10 Dec').click();
    await fixture.whenStable();

    expect(store.log).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ kind: 'lift', session: 'chest-triceps' }),
      '2026-12-10',
    );
  });

  it('opens on today when the day asked for is too long ago', async () => {
    const { element } = await setup('chest-triceps', '2026-11-30');

    expect(getButton(element, 'Complete mission')).toBeTruthy();
  });

  it('keeps each set as it is ticked, so leaving before completing loses nothing', async () => {
    const { fixture, element, store } = await setup('chest-triceps');
    const bench = element.querySelector<HTMLElement>('[aria-label="Bench press"]');
    if (!bench) {
      throw new Error('No bench press card');
    }

    getButton(bench, '✓').click();
    await fixture.whenStable();

    const kept = store.saveLiftProgress.mock.lastCall?.[0];
    expect(kept).toMatchObject({ date: '2026-12-12', session: 'chest-triceps', effort: 'steady' });
    expect(kept?.exercises.find((e) => e.exerciseId === 'exercise-bench-press')?.sets).toEqual([
      { reps: 8, isDone: true },
      { reps: 8, isDone: false },
      { reps: 8, isDone: false },
    ]);
  });

  it('carries on a lift day where it was left, from a mission or the tab', async () => {
    const data = aQuest({
      liftsInProgress: [{ ...aLiftInProgress('2026-12-12', 2), effort: 'easy' }],
    });

    for (const activity of ['chest-triceps', undefined]) {
      TestBed.resetTestingModule();
      const { element } = await setup(activity, undefined, data);
      const bench = element.querySelector<HTMLElement>('[aria-label="Bench press"]');

      expect(getButton(element, 'Chest & triceps').getAttribute('aria-pressed')).toBe('true');
      expect(getButton(element, 'Easy').getAttribute('aria-pressed')).toBe('true');
      expect(element.querySelectorAll('app-exercise-card')).toHaveLength(1);
      expect(bench?.textContent).toContain('2 of 3 sets');
    }
  });

  it("fills in a run with the run plan's distance for the day", async () => {
    const { element } = await setup(
      'run',
      undefined,
      aQuest({ runWeeks: [aRunWeek('2026-12-07', 5, 6, 10)] }),
    );

    const distance = element.querySelector<HTMLIonInputElement>('[formcontrolname="distance"]');
    expect(distance?.value).toBe(10);
    expect(getByText(element, 'Your run plan says 10 km')).toBeTruthy();
  });

  it("changes the filled-in distance to the run plan's for another day picked", async () => {
    const { fixture, element } = await setup(
      'run',
      '2026-12-10',
      aQuest({ runWeeks: [aRunWeek('2026-12-07', 5, 6, 10)] }),
    );
    await fixture.whenStable();

    expect(getByText(element, 'Your run plan says 6 km')).toBeTruthy();
  });
});
