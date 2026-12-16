import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import type { Weekday } from '@shared/models/iso-date.models';
import type { AddedItem } from '@shared/ui/add-item.models';
import { getButton, getByText } from '../../../../testing/dom';
import { PlanDaySheet } from './plan-day';
import type { PlanAmountStep, PlanDayVm } from './plan-day.models';

describe('PlanDaySheet', () => {
  const day: PlanDayVm = {
    title: 'Saturday',
    rows: [
      {
        index: 0,
        name: 'Yoga',
        icon: '',
        amount: '30 min',
        canStep: true,
        canStepDown: true,
      },
    ],
    isRest: false,
    warning: undefined,
    swapWith: [{ weekday: 'sun', label: 'Sun · Rest' }],
  };

  async function setup() {
    TestBed.configureTestingModule({ providers: [provideIonicAngular()] });
    const fixture = TestBed.createComponent(PlanDaySheet);
    fixture.componentRef.setInput('day', day);
    fixture.componentRef.setInput('groups', [
      {
        id: 'cardio',
        title: 'Cardio',
        choices: [{ id: 'swim', label: 'Swim', detail: '', icon: '' }],
      },
    ]);
    fixture.componentRef.setInput('ownMinutes', [{ id: '30', label: '30 min' }]);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const sheet = fixture.componentInstance;
    const steps: PlanAmountStep[] = [];
    const removed: number[] = [];
    const added: string[] = [];
    const swaps: Weekday[] = [];
    sheet.step.subscribe((s) => steps.push(s));
    sheet.remove.subscribe((i) => removed.push(i));
    sheet.add.subscribe((a) => added.push(a));
    sheet.swapWith.subscribe((w) => swaps.push(w));
    return { fixture, element, sheet, steps, removed, added, swaps };
  }

  function byLabel(root: HTMLElement, label: string): HTMLElement {
    const found = root.querySelector<HTMLElement>(`[aria-label="${label}"]`);
    if (!found) {
      throw new Error(`No "${label}".`);
    }
    return found;
  }

  it('steps, removes and swaps from the day', async () => {
    const { element, steps, removed, swaps } = await setup();

    byLabel(element, 'More Yoga').click();
    byLabel(element, 'Less Yoga').click();
    byLabel(element, 'Remove Yoga').click();
    getButton(element, 'Sun · Rest').click();

    expect(steps).toEqual([
      { index: 0, direction: 1 },
      { index: 0, direction: -1 },
    ]);
    expect(removed).toEqual([0]);
    expect(swaps).toEqual(['sun']);
  });

  it('opens the activities to add one, then shows the day again', async () => {
    const { fixture, element, added } = await setup();

    getButton(element, 'Add a session').click();
    await fixture.whenStable();
    getByText(element, 'Swim').closest('button')?.click();
    await fixture.whenStable();

    expect(added).toEqual(['swim']);
    expect(getByText(element, 'Yoga')).toBeTruthy();
  });

  it('creates an activity of their own', async () => {
    const { fixture, element, sheet } = await setup();
    const created: AddedItem[] = [];
    sheet.create.subscribe((item) => created.push(item));

    getButton(element, 'Add a session').click();
    await fixture.whenStable();
    getButton(element, '+ Create your own').click();
    await fixture.whenStable();
    const input = element.querySelector('ion-input');
    input?.dispatchEvent(new CustomEvent('ionInput', { detail: { value: 'Spin' } }));
    await fixture.whenStable();
    element.querySelector('form')?.dispatchEvent(new Event('submit'));

    expect(created).toEqual([{ name: 'Spin', choice: '30' }]);
  });
});
