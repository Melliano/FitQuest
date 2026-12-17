import type { WhatsNewNote } from '@core/models/whats-new.models';
import {
  barbellOutline,
  calendarClearOutline,
  flameOutline,
  statsChartOutline,
  swapHorizontalOutline,
} from 'ionicons/icons';

/**
 * Every "What's new" note, newest first. A PR that changes something a person would notice adds
 * its note here, with the next id (docs/contributing.md, "What's new notes"). Never change an id.
 */
export const WHATS_NEW: readonly WhatsNewNote[] = [
  {
    id: 5,
    released: '2026-12-17',
    kind: 'new',
    icon: swapHorizontalOutline,
    title: 'Hold a session to swap it',
    text: 'Did yoga instead of your run? Hold the run on Today and pick what you did.',
  },
  {
    id: 4,
    released: '2026-12-17',
    kind: 'new',
    icon: barbellOutline,
    title: 'Best sets on your lifts',
    text: 'Each lift shows your best set instead of an estimated max.',
    link: '/today/lifts',
  },
  {
    id: 3,
    released: '2026-12-17',
    kind: 'new',
    icon: flameOutline,
    title: 'One calorie mission',
    text: "Log your calories and stay within your goal in one tick. On a day you go over, it's crossed out.",
  },
  {
    id: 2,
    released: '2026-12-17',
    kind: 'new',
    icon: calendarClearOutline,
    title: 'A ring round each date',
    text: "The day strip on Today fills a ring as you finish a day's missions.",
  },
  {
    id: 1,
    released: '2026-12-17',
    kind: 'new',
    icon: statsChartOutline,
    title: 'See how your points add up',
    text: 'Tap your points on Today for every point, by day and by kind.',
    link: '/today/points',
  },
];
