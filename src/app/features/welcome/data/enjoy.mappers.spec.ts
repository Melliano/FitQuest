import { emptyQuest } from '@core/quest/defaults';
import { planDay } from '../../../../testing/builders/quest';
import { enjoyLoop, hasLifts, suggestWeek, toEnjoyItems, toggleEnjoy } from './enjoy.mappers';

describe('enjoy mappers', () => {
  it('lists every activity with what it earns, ticking the picks', () => {
    const items = toEnjoyItems(['lifting', 'yoga']);

    expect(items.map((i) => [i.label, i.detail, i.checked])).toEqual([
      ['Lifting', '+60', true],
      ['Running', 'per km', false],
      ['Walking', 'per km', false],
      ['Cycling', 'per km', false],
      ['Swimming', 'per km', false],
      ['Yoga', '+60 at 30 min', true],
      ['Pilates', '+60 at 30 min', false],
      ['Stretching', '+60 at 30 min', false],
    ]);
  });

  it('ticks and unticks, keeping the listed order', () => {
    expect(toggleEnjoy(['yoga'], 'lifting')).toEqual(['lifting', 'yoga']);
    expect(toggleEnjoy(['lifting', 'yoga'], 'yoga')).toEqual(['lifting']);
    expect(toggleEnjoy(['yoga'], 'darts')).toEqual(['yoga']);
  });

  it('builds a week: lifts Mon/Wed/Fri, cardio taking turns between, yoga added Tue and Fri', () => {
    expect(suggestWeek(['lifting', 'run', 'walk', 'yoga'])).toEqual({
      mon: planDay('chest-triceps'),
      tue: planDay('run', 'yoga'),
      wed: planDay('back-biceps'),
      thu: planDay('walk'),
      fri: planDay('shoulders-legs', 'yoga'),
      sat: planDay('run'),
      sun: planDay(),
    });
  });

  it('spreads cardio over four days without lifting, and timed sessions on their own days', () => {
    expect(suggestWeek(['swim', 'pilates', 'stretching'])).toEqual({
      mon: planDay('swim'),
      tue: planDay('pilates'),
      wed: planDay('swim'),
      thu: planDay(),
      fri: planDay('swim', 'stretching'),
      sat: planDay('swim'),
      sun: planDay(),
    });
  });

  it('suggests 3 lifts and 3 runs when nothing is picked', () => {
    expect(suggestWeek([])).toEqual(emptyQuest().settings.plan);
  });

  it('loops a tapped day through the lifts and the picks, then rest', () => {
    expect(enjoyLoop(['run', 'yoga'])).toEqual([planDay('run'), planDay('yoga'), planDay()]);
  });

  it('knows when the plan has a lift day', () => {
    expect(hasLifts(suggestWeek(['run']))).toBe(false);
    expect(hasLifts(suggestWeek(['lifting']))).toBe(true);
  });
});
