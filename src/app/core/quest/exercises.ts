import type {
  EntryId,
  Equipment,
  Exercise,
  ExerciseDraft,
  LiftSession,
  QuestData,
  QuestSettings,
} from '@core/models/quest.models';
import { DEFAULT_EXERCISES } from './defaults';
import { EXERCISE_LIBRARY } from './exercise-library';

/** The person's exercise list with one more at the end. */
export function addExercise(data: QuestData, draft: ExerciseDraft, id: EntryId): QuestData {
  const exercise: Exercise = { ...draft, name: draft.name.trim(), id, archived: false };
  return { ...data, exercises: [...data.exercises, exercise] };
}

export function updateExercise(data: QuestData, id: EntryId, draft: ExerciseDraft): QuestData {
  return {
    ...data,
    exercises: data.exercises.map((e) =>
      e.id === id ? { ...e, ...draft, name: draft.name.trim() } : e,
    ),
  };
}

/** Takes an exercise off the list and the picker. Its sets, history and bests stay. */
export function archiveExercise(data: QuestData, id: EntryId): QuestData {
  return {
    ...data,
    exercises: data.exercises.map((e) => (e.id === id ? { ...e, archived: true } : e)),
  };
}

/** The exercises on the list, in order, for one session or all of them. */
export function activeExercises(data: QuestData, session?: LiftSession): readonly Exercise[] {
  return data.exercises.filter(
    (e) => !e.archived && (session === undefined || e.sessions.includes(session)),
  );
}

/**
 * Common exercises the person could add, from the starter list and the library, for one session or
 * all of them. Any with the same name as one on their list is left out.
 */
export function suggestedExercises(data: QuestData, session?: LiftSession): readonly Exercise[] {
  const names = new Set(activeExercises(data).map((e) => sameName(e.name)));
  const seen = new Set<string>();
  return [...DEFAULT_EXERCISES, ...EXERCISE_LIBRARY].filter((e) => {
    const name = sameName(e.name);
    const isNew = !names.has(name) && !seen.has(name);
    seen.add(name);
    return isNew && (session === undefined || e.sessions.includes(session));
  });
}

/** A suggestion by its id, ready to add to the person's list. */
export function suggestionDraft(id: string): ExerciseDraft | undefined {
  const exercise = [...DEFAULT_EXERCISES, ...EXERCISE_LIBRARY].find((e) => e.id === id);
  if (exercise === undefined) {
    return undefined;
  }
  return {
    name: exercise.name,
    sessions: exercise.sessions,
    equipment: exercise.equipment,
    trackBy: exercise.trackBy,
    targetSets: exercise.targetSets,
    targetReps: exercise.targetReps,
    stepKg: exercise.stepKg,
  };
}

/** A new exercise the person names themselves: 3 × 10 to start, editable later in My lifts. */
export function customExerciseDraft(
  name: string,
  session: LiftSession,
  equipment: Equipment,
): ExerciseDraft {
  const isBodyweight = equipment === 'bodyweight';
  return {
    name: name.trim(),
    sessions: [session],
    equipment,
    trackBy: isBodyweight ? 'reps' : 'weight',
    targetSets: 3,
    targetReps: 10,
    stepKg: isBodyweight || equipment === 'dumbbells' ? 1 : 2.5,
  };
}

function sameName(name: string): string {
  return name.trim().toLowerCase();
}

/** Settings with some fields changed. The plan has its own rules (plan.ts). */
export function changeSettings(
  data: QuestData,
  changes: Partial<Omit<QuestSettings, 'plan' | 'pastPlans'>>,
): QuestData {
  return { ...data, settings: { ...data.settings, ...changes } };
}
