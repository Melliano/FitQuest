import { TestBed } from '@angular/core/testing';
import { getButton, getByText } from '../../../../testing/dom';
import { PICKER_FILTERS } from '../data/lift-log.mappers';
import type { PickerRowVm } from '../data/lift-log.models';
import { ExercisePicker } from './exercise-picker';

const ROWS: readonly PickerRowVm[] = [
  { id: 'exercise-deadlift', name: 'Deadlift', meta: 'Barbell · 3 × 5', isAdded: true },
  { id: 'exercise-bicep-curl', name: 'Bicep curl', meta: 'Dumbbells · 3 × 10', isAdded: false },
];

describe('ExercisePicker', () => {
  async function setup(rows = ROWS) {
    const fixture = TestBed.createComponent(ExercisePicker);
    fixture.componentRef.setInput('filters', PICKER_FILTERS);
    fixture.componentRef.setInput('filter', 'back-biceps');
    fixture.componentRef.setInput('rows', rows);
    await fixture.whenStable();
    const picked = vi.fn<(id: string) => void>();
    const filtered = vi.fn<(id: string) => void>();
    fixture.componentInstance.pick.subscribe(picked);
    fixture.componentInstance.filterChange.subscribe(filtered);
    return { element: fixture.nativeElement as HTMLElement, picked, filtered };
  }

  it('picks an exercise that is not on the log yet', async () => {
    const { element, picked } = await setup();

    getByText(element, 'Bicep curl').click();

    expect(picked).toHaveBeenCalledExactlyOnceWith('exercise-bicep-curl');
  });

  it('can’t add an exercise twice', async () => {
    const { element } = await setup();

    expect(getByText(element, 'Deadlift').closest('button')?.disabled).toBe(true);
  });

  it('filters by body area', async () => {
    const { element, filtered } = await setup();

    getButton(element, 'All').click();

    expect(filtered).toHaveBeenCalledExactlyOnceWith('all');
  });

  it('says where to add exercises when a day has none', async () => {
    const { element } = await setup([]);

    expect(getByText(element, 'No exercises for this day yet.')).toBeTruthy();
  });
});
