import { TestBed } from '@angular/core/testing';
import { clockTime } from '@shared/util/clock-time';
import { createClockServiceMock, provideClockServiceMock } from '@core/platform/clock.service.mock';
import {
  aLift,
  aLiftInProgress,
  aQuest,
  aRun,
  aRunWeek,
  day,
  TODAY,
  planDay,
} from '../../../testing/builders/quest';
import { toBackup } from './backup';
import { emptyQuest, toEntryId } from './defaults';
import {
  createQuestRepositoryMock,
  provideQuestRepositoryMock,
  type QuestRepositoryMock,
} from './quest.repository.mock';
import { QuestStore } from './quest.store';

describe('QuestStore', () => {
  let repository: QuestRepositoryMock;

  async function setup(data = aQuest()) {
    repository = createQuestRepositoryMock();
    repository.load.mockResolvedValue(data);
    TestBed.configureTestingModule({
      providers: [
        provideQuestRepositoryMock(repository),
        provideClockServiceMock(createClockServiceMock(TODAY)),
      ],
    });
    const store = TestBed.inject(QuestStore);
    await store.load();
    return store;
  }

  it('loads the saved data', async () => {
    const data = aQuest({ treats: [] });

    expect((await setup(data)).$data()).toBe(data);
  });

  it("plans this week's run distances and saves them", async () => {
    const store = await setup();

    store.setRunWeek(day('2026-12-07'), [5, 6, 10]);

    expect(store.$data().runWeeks).toEqual([aRunWeek('2026-12-07', 5, 6, 10)]);
    expect(repository.save).toHaveBeenCalledExactlyOnceWith(store.$data());
  });

  it('leaves a week that is already over alone', async () => {
    const store = await setup();

    store.setRunWeek(day('2026-11-30'), [5, 6, 10]);

    expect(store.$data().runWeeks).toEqual([]);
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('previews points without saving anything', async () => {
    const store = await setup();

    const preview = store.preview({ kind: 'calories', kcal: 1480 });

    expect(preview.total).toBe(10);
    expect(store.$data().calories).toEqual([]);
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('saves a logged entry and updates the balance', async () => {
    const store = await setup();

    const earned = store.log({ kind: 'calories', kcal: 1480 });

    expect(earned.total).toBe(10);
    expect(store.$summary().balance).toBe(10);
    expect(repository.save).toHaveBeenCalledExactlyOnceWith(store.$data());
  });

  it('fills in a missed day, which counts for that day', async () => {
    const store = await setup();

    const earned = store.log({ kind: 'calories', kcal: 1600 }, day('2026-12-10'));

    expect(earned.total).toBe(40);
    expect(store.$data().calories).toEqual([{ date: '2026-12-10', kcal: 1600 }]);
  });

  it('keeps a lift day in progress and saves it, until it is completed', async () => {
    const store = await setup();
    const progress = aLiftInProgress('2026-12-12');

    store.saveLiftProgress(progress);
    expect(store.$data().liftsInProgress).toEqual([progress]);
    expect(repository.save).toHaveBeenLastCalledWith(store.$data());

    store.log({ kind: 'lift', session: 'chest-triceps', effort: 'steady', sets: [] });
    expect(store.$data().liftsInProgress).toEqual([]);
    expect(store.$data().workouts).toHaveLength(1);
  });

  it('keeps a lift in progress when something else is logged, and can forget it', async () => {
    const progress = aLiftInProgress('2026-12-12');
    const store = await setup(aQuest({ liftsInProgress: [progress] }));

    store.log({ kind: 'calories', kcal: 1480 });
    expect(store.$data().liftsInProgress).toEqual([progress]);

    store.clearLiftProgress(TODAY);
    expect(store.$data().liftsInProgress).toEqual([]);
  });

  it('does not keep a lift in progress for a day that cannot be logged', async () => {
    const store = await setup();

    store.saveLiftProgress(aLiftInProgress('2026-12-13'));

    expect(store.$data().liftsInProgress).toEqual([]);
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('does not save a day more than a week back', async () => {
    const store = await setup();

    expect(store.log({ kind: 'calories', kcal: 1600 }, day('2026-12-04')).total).toBe(0);
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('warns when fixing an old day would leave less than has been spent', async () => {
    const store = await setup(
      aQuest({
        calories: [{ date: day('2026-12-10'), kcal: 1600 }],
        redemptions: [
          { id: toEntryId('r'), treatId: toEntryId('t'), title: 'Coffee', cost: 40, date: TODAY },
        ],
      }),
    );

    expect(store.wouldOverspend({ kind: 'calories', kcal: 2400 }, day('2026-12-10'))).toBe(true);
    expect(store.wouldOverspend({ kind: 'calories', kcal: 1500 }, day('2026-12-10'))).toBe(false);
  });

  it('spends points on a treat it can afford', async () => {
    const store = await setup(
      aQuest({ treats: [{ id: toEntryId('t'), title: 'Coffee', cost: 10 }] }),
    );
    store.log({ kind: 'calories', kcal: 1480 });

    const result = store.redeem(toEntryId('t'));

    expect(result.status).toBe('redeemed');
    expect(store.$summary().balance).toBe(0);
  });

  it('does not save when a treat costs too much', async () => {
    const store = await setup(
      aQuest({ treats: [{ id: toEntryId('t'), title: 'Spa day', cost: 12000 }] }),
    );

    expect(store.redeem(toEntryId('t')).status).toBe('not-enough-points');
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('keeps points already earned when the plan changes', async () => {
    const store = await setup(aQuest({ workouts: [aLift('2026-12-07', 'chest-triceps')] }));
    const before = store.$summary().earned;
    const plan = store.$data().settings.plan;

    store.changePlan({ ...plan, mon: planDay('run'), tue: plan.mon });

    expect(store.$summary().earned).toBe(before);
    expect(store.$data().settings.plan.mon).toEqual(planDay('run'));
    expect(repository.save).toHaveBeenCalledOnce();
  });

  it('does not save an unchanged plan', async () => {
    const store = await setup();

    store.changePlan({ ...store.$data().settings.plan });

    expect(repository.save).not.toHaveBeenCalled();
  });

  it('exports a backup named after today', async () => {
    expect((await setup()).exportBackup().fileName).toBe('fitquest-backup-2026-12-12.json');
  });

  it('adds a treat', async () => {
    const store = await setup(aQuest({ treats: [] }));

    store.addTreat('Headphones', 5000);

    expect(store.$data().treats).toEqual([{ id: 'id-1', title: 'Headphones', cost: 5000 }]);
  });

  it('renames a treat and saves it', async () => {
    const treat = { id: toEntryId('t'), title: 'Coffee', cost: 10 };
    const store = await setup(aQuest({ treats: [treat] }));

    store.updateTreat(treat.id, { title: 'Flat white', cost: 20 });

    expect(store.$data().treats).toEqual([{ id: 't', title: 'Flat white', cost: 20 }]);
    expect(repository.save).toHaveBeenCalledExactlyOnceWith(store.$data());
  });

  it('deletes a treat and can put it back', async () => {
    const treat = { id: toEntryId('t'), title: 'Coffee', cost: 10 };
    const store = await setup(aQuest({ treats: [treat] }));

    store.removeTreat(treat.id);
    expect(store.$data().treats).toEqual([]);

    store.restoreTreat(treat);
    expect(store.$data().treats).toEqual([treat]);
  });

  it('restores a backup and saves it', async () => {
    const store = await setup(aQuest({ treats: [] }));
    const backup = toBackup(
      aQuest({ treats: [{ id: toEntryId('t'), title: 'Coffee', cost: 10 }] }),
      TODAY,
    );

    expect(store.importBackup(backup.text)).toBe('imported');
    expect(store.$data().treats).toEqual([{ id: 't', title: 'Coffee', cost: 10 }]);
    expect(repository.save).toHaveBeenCalledExactlyOnceWith(store.$data());
  });

  it('keeps the data when a backup is unreadable', async () => {
    const data = aQuest();
    const store = await setup(data);

    expect(store.importBackup('not a backup')).toBe('unreadable');
    expect(store.$data()).toBe(data);
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('sets up with a first weigh-in and every onboarding answer', async () => {
    const store = await setup();
    const bench = toEntryId('exercise-bench-press');
    const reminders = {
      ...emptyQuest().settings.reminders,
      liftDay: { on: true, time: clockTime('06:30') },
    };
    const runsOnly = {
      ...emptyQuest().settings.plan,
      mon: planDay('run'),
      wed: planDay(),
      fri: planDay(),
    } as const;

    store.setUp({
      currentKg: 92.4,
      goalKg: 85,
      weightGoalAim: { by: 'pace', kgPerWeek: 0.25 },
      calorieGoal: 2000,
      bodyWeightUnit: 'st',
      plan: runsOnly,
      exercises: emptyQuest().exercises.filter((e) => e.id === bench),
      treatIds: [toEntryId('treat-spa')],
      liftUnit: 'lb',
      distanceUnit: 'mi',
      theme: 'dark',
      reminders,
      steps: { on: false, target: 8000 },
    });

    expect(store.$data().weighIns).toEqual([{ date: TODAY, kg: 92.4 }]);
    expect(store.$data().settings).toMatchObject({
      startWeightKg: 92.4,
      goalWeightKg: 85,
      weightGoalAim: { by: 'pace', kgPerWeek: 0.25 },
      calorieGoal: 2000,
      units: { bodyWeight: 'st', lifts: 'lb', distance: 'mi' },
      theme: 'dark',
      reminders,
      plan: runsOnly,
      steps: { on: false, target: 8000 },
    });
    expect(store.$data().exercises.map((e) => e.id)).toEqual([bench]);
    expect(store.$data().treats.map((t) => t.title)).toEqual(['Spa day']);
    expect(repository.save).toHaveBeenCalledExactlyOnceWith(store.$data());
  });

  it('marks today as rested when the plan makes it a rest day', async () => {
    const data = aQuest();
    const store = await setup(
      aQuest({ settings: { ...data.settings, plan: { ...data.settings.plan, sat: planDay() } } }),
    );

    store.toggleRest();

    expect(store.$data().restDays).toEqual([TODAY]);
    expect(repository.save).toHaveBeenCalledExactlyOnceWith(store.$data());
  });

  it('saves nothing when today is not a rest day', async () => {
    const store = await setup();

    store.toggleRest();

    expect(repository.save).not.toHaveBeenCalled();
  });

  it('marks a missed rest day from last week, but not one too long ago', async () => {
    const store = await setup();

    store.toggleRest(day('2026-12-06'));
    store.toggleRest(day('2026-11-29'));

    expect(store.$data().restDays).toEqual(['2026-12-06']);
  });

  it("unticks a missed day's mission, but not one too long ago", async () => {
    const store = await setup(
      aQuest({ workouts: [aRun('2026-12-10', 5, 1800), aRun('2026-12-01', 5, 1800)] }),
    );

    expect(store.untickMission('session-0', day('2026-12-01'))).toBeUndefined();
    expect(store.untickMission('session-0', day('2026-12-10'))?.workouts).toHaveLength(1);
    expect(store.$data().workouts.map((w) => w.date)).toEqual(['2026-12-01']);
  });

  it('starts again from an empty quest and saves it', async () => {
    const store = await setup(aQuest({ workouts: [aLift(TODAY)] }));

    store.startAgain();

    expect(store.$data()).toEqual(emptyQuest());
    expect(store.$data().workouts).toEqual([]);
    expect(repository.save).toHaveBeenCalledExactlyOnceWith(store.$data());
  });

  it('saves a new exercise and returns its id', async () => {
    const store = await setup();

    const id = store.addExercise({
      name: 'Romanian deadlift',
      sessions: ['back-biceps'],
      equipment: 'barbell',
      trackBy: 'weight',
      targetSets: 3,
      targetReps: 10,
      stepKg: 2.5,
    });

    expect(store.$data().exercises.at(-1)?.id).toBe(id);
    expect(repository.save).toHaveBeenCalledExactlyOnceWith(store.$data());
  });

  it('saves an activity of their own and returns its id', async () => {
    const store = await setup();

    const id = store.addActivity({ name: ' Spin class ', targetMinutes: 45 });

    expect(store.$data().activities).toEqual([{ id, name: 'Spin class', targetMinutes: 45 }]);
    expect(repository.save).toHaveBeenCalledExactlyOnceWith(store.$data());
  });

  it('saves changed settings', async () => {
    const store = await setup();

    store.changeSettings({ theme: 'dark' });

    expect(store.$data().settings.theme).toBe('dark');
    expect(repository.save).toHaveBeenCalledOnce();
  });
});
