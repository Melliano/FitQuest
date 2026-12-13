import { TestBed } from '@angular/core/testing';
import { getButton, getByText } from '../../../../testing/dom';
import type { ExerciseCardVm, SetChange } from '../data/lift-log.models';
import { ExerciseCard } from './exercise-card';

const CARD: ExerciseCardVm = {
  id: 'exercise-bench-press',
  name: 'Bench press',
  last: 'Last: 3 × 8 at 72.5 kg',
  hint: 'You hit 3 × 8 last time, so try 75 kg today',
  weightLabel: 'kg',
  rows: [
    { label: '1', weight: 75, reps: 8, isDone: true },
    { label: '2', weight: 75, reps: 8, isDone: false },
  ],
  today: 'Est. 1RM today 95 kg',
  isNewBest: true,
  progress: '1 of 2 sets',
};

describe('ExerciseCard', () => {
  async function setup() {
    const fixture = TestBed.createComponent(ExerciseCard);
    fixture.componentRef.setInput('card', CARD);
    await fixture.whenStable();
    const changed = vi.fn<(change: SetChange) => void>();
    const ticked = vi.fn<(index: number) => void>();
    fixture.componentInstance.setChange.subscribe(changed);
    fixture.componentInstance.tick.subscribe(ticked);
    return { element: fixture.nativeElement as HTMLElement, changed, ticked };
  }

  it('shows the hint, progress and a new best', async () => {
    const { element } = await setup();

    expect(getByText(element, 'so try 75 kg today')).toBeTruthy();
    expect(getByText(element, '1 of 2 sets')).toBeTruthy();
    expect(getByText(element, 'New best')).toBeTruthy();
  });

  it('sends a typed weight as a number', async () => {
    const { element, changed } = await setup();
    const input = element.querySelector<HTMLInputElement>('input[aria-label="Set 2 kg"]');
    if (!input) {
      throw new Error('No weight input');
    }

    input.value = '77.5';
    input.dispatchEvent(new Event('change'));

    expect(changed).toHaveBeenCalledExactlyOnceWith({ index: 1, field: 'weight', value: 77.5 });
  });

  it('ticks a set', async () => {
    const { element, ticked } = await setup();

    const [, second] = [...element.querySelectorAll<HTMLElement>('button.tick')];
    second?.click();

    expect(ticked).toHaveBeenCalledExactlyOnceWith(1);
    expect(getButton(element, '+ Add set')).toBeTruthy();
  });
});
