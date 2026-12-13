import { TestBed } from '@angular/core/testing';
import { flameOutline } from 'ionicons/icons';
import { getByText } from '../../../testing/dom';
import { GoalRow } from './goal-row';
import type { GoalRowVm } from './goal-row.models';

function aGoalRow(overrides: Partial<GoalRowVm> = {}): GoalRowVm {
  return {
    id: 'within-calories',
    title: 'Stay within 1,750 kcal',
    detail: '270 kcal left · counts at midnight',
    points: '+30',
    isDone: false,
    tone: 'food',
    icon: flameOutline,
    ...overrides,
  };
}

describe('GoalRow', () => {
  async function setup(goal: GoalRowVm) {
    const fixture = TestBed.createComponent(GoalRow);
    fixture.componentRef.setInput('goal', goal);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the title, detail and points', async () => {
    const element = await setup(aGoalRow());

    expect(getByText(element, 'Stay within 1,750 kcal')).toBeTruthy();
    expect(getByText(element, '270 kcal left · counts at midnight')).toBeTruthy();
    expect(getByText(element, '+30')).toBeTruthy();
  });

  it('marks a finished mission as done in words, not just colour', async () => {
    const element = await setup(aGoalRow({ isDone: true, detail: '1,480 kcal logged' }));

    expect(element.querySelector('[aria-label="Done"]')).not.toBeNull();
    expect(getByText(element, '1,480 kcal logged · done')).toBeTruthy();
  });

  it('celebrates a mission done just now, and not one that was already done', async () => {
    const justDone = await setup(aGoalRow({ isDone: true, isJustDone: true }));
    const done = await setup(aGoalRow({ isDone: true }));

    expect(justDone.querySelector('.row')?.classList.contains('just-done')).toBe(true);
    expect(justDone.querySelector('app-tick')?.classList.contains('celebrate')).toBe(true);
    expect(done.querySelector('.row')?.classList.contains('just-done')).toBe(false);
  });

  it('shows an empty tick on a mission still to do', async () => {
    const element = await setup(aGoalRow());

    expect(element.querySelector('[aria-label="Not done"]')).not.toBeNull();
  });

  it('shows a progress bar only when given a percentage', async () => {
    const plain = await setup(aGoalRow());
    const withBar = await setup(aGoalRow({ percent: 40 }));

    expect(plain.querySelector('app-progress-bar')).toBeNull();
    expect(withBar.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('40');
  });
});
