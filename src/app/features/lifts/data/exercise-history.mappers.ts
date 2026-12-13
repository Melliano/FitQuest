import type { Exercise, LiftSet, QuestData } from '@core/models/quest.models';
import type { DatedBest, ExerciseSession } from '@core/models/strength.models';
import { exerciseDetail, liftLabel } from '@core/quest/labels';
import { exerciseBests, exerciseSessions } from '@core/quest/strength';
import type { IsoDate } from '@shared/models/iso-date.models';
import type { LiftUnit } from '@shared/models/units.models';
import { assertNever } from '@shared/util/assert-never';
import { toLineChart } from '@shared/util/chart';
import { addDays, formatDayMonth, formatShortDate } from '@shared/util/dates';
import { formatLift, formatLiftNumber, liftToUnit } from '@shared/util/units';
import type {
  ExerciseHistoryVm,
  HistoryBestVm,
  HistoryRange,
  HistorySessionVm,
  TrendTone,
} from './lifts.models';

const RANGE_DAYS = { '8w': 56, '6m': 182 } as const;
const RANGE_NAMES = { '8w': '8 weeks', '6m': '6 months' } as const;
/** How many sessions the list shows. */
const RECENT_SESSIONS = 10;
/** Changes smaller than this read as "Level". */
const LEVEL = 0.1;

export const HISTORY_RANGES: readonly { readonly id: HistoryRange; readonly label: string }[] = [
  { id: '8w', label: '8 wk' },
  { id: '6m', label: '6 mo' },
  { id: 'all', label: 'All' },
];

export function parseHistoryRange(id: string): HistoryRange | undefined {
  return HISTORY_RANGES.find((r) => r.id === id)?.id;
}

function isReps(exercise: Exercise): boolean {
  return exercise.trackBy === 'reps';
}

function score(exercise: Exercise, session: ExerciseSession): number {
  return isReps(exercise) ? session.mostReps : session.bestOneRepMax;
}

function amount(exercise: Exercise, value: number, unit: LiftUnit): string {
  return isReps(exercise) ? `${value} reps` : formatLift(value, unit);
}

/** "72.5 kg × 8, 8, 7"; mixed weights are split with " · ". Reps-only: "12, 10, 9 reps". */
export function setsLine(exercise: Exercise, sets: readonly LiftSet[], unit: LiftUnit): string {
  if (isReps(exercise)) {
    return `${sets.map((s) => s.reps).join(', ')} reps`;
  }
  const groups = sets.reduce<readonly { readonly kg: number; readonly reps: readonly number[] }[]>(
    (all, set) => {
      const last = all.at(-1);
      return last?.kg === set.kg
        ? [...all.slice(0, -1), { kg: last.kg, reps: [...last.reps, set.reps] }]
        : [...all, { kg: set.kg, reps: [set.reps] }];
    },
    [],
  );
  return groups.map((g) => `${formatLift(g.kg, unit)} × ${g.reps.join(', ')}`).join(' · ');
}

function since(range: HistoryRange, today: IsoDate): IsoDate | undefined {
  switch (range) {
    case '8w':
    case '6m':
      return addDays(today, -RANGE_DAYS[range]);
    case 'all':
      return undefined;
    default:
      return assertNever(range);
  }
}

function trend(
  exercise: Exercise,
  sessions: readonly ExerciseSession[],
  range: HistoryRange,
  today: IsoDate,
  unit: LiftUnit,
): { readonly text: string | undefined; readonly tone: TrendTone } {
  const from = since(range, today);
  const before = from === undefined ? sessions.slice(0, 1) : sessions.filter((s) => s.date < from);
  const first = sessions.at(0);
  if (before.length === 0 || first === undefined || sessions.length < 2) {
    return { text: undefined, tone: 'flat' };
  }
  const change =
    Math.max(...sessions.map((s) => score(exercise, s))) -
    Math.max(...before.map((s) => score(exercise, s)));
  if (Math.abs(change) < LEVEL) {
    return { text: 'Level', tone: 'flat' };
  }
  const when = range === 'all' ? `since ${formatDayMonth(first.date)}` : `in ${RANGE_NAMES[range]}`;
  return {
    text: `${change > 0 ? '▲' : '▼'} ${amount(exercise, Math.abs(change), unit)} ${when}`,
    tone: change > 0 ? 'up' : 'down',
  };
}

function best(label: string, value: DatedBest | undefined, unit: LiftUnit): HistoryBestVm {
  return value === undefined
    ? { label, value: '–', when: '' }
    : { label, value: formatLift(value.kg, unit), when: formatDayMonth(value.date) };
}

function bestsOf(
  exercise: Exercise,
  sessions: readonly ExerciseSession[],
  unit: LiftUnit,
): readonly HistoryBestVm[] {
  const bests = exerciseBests(sessions);
  if (isReps(exercise)) {
    return [
      {
        label: 'Most reps',
        value: bests.mostReps ? `${bests.mostReps.reps}` : '–',
        when: bests.mostReps ? formatDayMonth(bests.mostReps.date) : '',
      },
    ];
  }
  const heaviest = best('Heaviest', bests.heaviest, unit);
  return [
    bests.heaviest
      ? { ...heaviest, when: `× ${bests.heaviest.reps} · ${heaviest.when}` }
      : heaviest,
    ...bests.forReps.map((r) => best(`${r.reps} reps`, r.best, unit)),
  ];
}

export function toExerciseHistoryVm(
  data: QuestData,
  id: string,
  range: HistoryRange,
  today: IsoDate,
): ExerciseHistoryVm | undefined {
  const exercise = data.exercises.find((e) => e.id === id);
  if (exercise === undefined) {
    return undefined;
  }
  const unit = data.settings.units.lifts;
  const sessions = exerciseSessions(data, exercise.id);
  const from = since(range, today);
  const shown = sessions.filter((s) => from === undefined || s.date >= from);
  const top = Math.max(0, ...sessions.map((s) => score(exercise, s)));
  const bestDate = sessions.find((s) => top > 0 && score(exercise, s) === top)?.date;
  const { text, tone } = trend(exercise, sessions, range, today, unit);
  const heroLabel = isReps(exercise) ? 'Most reps' : 'Estimated 1-rep max';
  return {
    name: exercise.name,
    detail: [exerciseDetail(exercise), ...exercise.sessions.map(liftLabel)].join(' · '),
    heroLabel,
    hero: top > 0 ? amount(exercise, top, unit) : '–',
    trend: text,
    trendTone: tone,
    chart: toLineChart(
      shown.map((s) => ({
        label: formatDayMonth(s.date),
        value: isReps(exercise) ? s.mostReps : liftToUnit(s.bestOneRepMax, unit),
      })),
      (v) => `${Math.round(v)}`,
      `${heroLabel} by session`,
    ),
    bests: bestsOf(exercise, sessions, unit),
    scoreLabel: isReps(exercise) ? 'Reps' : 'Est. 1RM',
    sessions: sessions
      .slice(-RECENT_SESSIONS)
      .reverse()
      .map((s): HistorySessionVm => ({
        date: formatShortDate(s.date),
        sets: setsLine(exercise, s.sets, unit),
        score: isReps(exercise) ? `${s.mostReps}` : formatLiftNumber(s.bestOneRepMax, unit),
        isBest: s.date === bestDate,
      })),
  };
}
