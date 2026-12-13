import type {
  EntryId,
  Exercise,
  ExerciseDraft,
  LiftSession,
  QuestData,
  QuestSettings,
} from '@core/models/quest.models';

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

/** Settings with some fields changed. The plan has its own rules (plan.ts). */
export function changeSettings(
  data: QuestData,
  changes: Partial<Omit<QuestSettings, 'plan' | 'pastPlans'>>,
): QuestData {
  return { ...data, settings: { ...data.settings, ...changes } };
}
