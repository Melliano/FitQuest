import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { EQUIPMENT } from '@core/quest/setting-options';
import type { AddedItem } from '@shared/ui/add-item.models';
import { getButton, getByText, typeInto } from '../../../../testing/dom';
import type { PickerRowVm } from '../data/lift-log.models';
import { ExercisePicker } from './exercise-picker';

const ROWS: readonly PickerRowVm[] = [
  { id: 'exercise-deadlift', name: 'Deadlift', meta: 'Barbell · 3 × 5', isAdded: true },
  { id: 'exercise-bicep-curl', name: 'Bicep curl', meta: 'Dumbbells · 3 × 10', isAdded: false },
];

const SUGGESTIONS: readonly PickerRowVm[] = [
  { id: 'exercise-face-pull', name: 'Face pull', meta: 'Cable · 3 × 15', isAdded: false },
];

describe('ExercisePicker', () => {
  async function setup(rows = ROWS, suggestions = SUGGESTIONS) {
    TestBed.configureTestingModule({ providers: [provideIonicAngular()] });
    const fixture = TestBed.createComponent(ExercisePicker);
    fixture.componentRef.setInput('title', 'Back & biceps');
    fixture.componentRef.setInput('rows', rows);
    fixture.componentRef.setInput('suggestions', suggestions);
    fixture.componentRef.setInput('equipment', EQUIPMENT);
    await fixture.whenStable();
    const picked = vi.fn<(id: string) => void>();
    const suggested = vi.fn<(id: string) => void>();
    const created = vi.fn<(item: AddedItem) => void>();
    fixture.componentInstance.pick.subscribe(picked);
    fixture.componentInstance.pickSuggestion.subscribe(suggested);
    fixture.componentInstance.create.subscribe(created);
    return { fixture, element: fixture.nativeElement as HTMLElement, picked, suggested, created };
  }

  it('picks an exercise from the day’s list that is not on the log yet', async () => {
    const { element, picked } = await setup();

    expect(getByText(element, 'My Back & biceps lifts')).toBeTruthy();
    getByText(element, 'Bicep curl').click();

    expect(picked).toHaveBeenCalledExactlyOnceWith('exercise-bicep-curl');
  });

  it('can’t add an exercise twice', async () => {
    const { element } = await setup();

    expect(getByText(element, 'Deadlift').closest('button')?.disabled).toBe(true);
  });

  it('offers more exercises for the same muscles', async () => {
    const { element, suggested } = await setup();

    expect(getByText(element, 'More for Back & biceps')).toBeTruthy();
    getByText(element, 'Face pull').click();

    expect(suggested).toHaveBeenCalledExactlyOnceWith('exercise-face-pull');
  });

  it('leaves out the more section when there is nothing else to suggest', async () => {
    const { element } = await setup(ROWS, []);

    expect(element.textContent).not.toContain('More for');
  });

  it('creates a new exercise with a name and equipment', async () => {
    const { fixture, element, created } = await setup([]);

    expect(getByText(element, 'None on your list yet.')).toBeTruthy();
    getButton(element, '+ Create new').click();
    await fixture.whenStable();
    typeInto(element, 'Straight-arm pulldown');
    getButton(element, 'Cable').click();
    await fixture.whenStable();
    getButton(element, 'Add').click();

    expect(created).toHaveBeenCalledExactlyOnceWith({
      name: 'Straight-arm pulldown',
      choice: 'cable',
    });
  });
});
