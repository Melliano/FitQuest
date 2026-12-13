import { TestBed } from '@angular/core/testing';
import { provideIonicAngular, type ReorderEndCustomEvent } from '@ionic/angular';
import { DEFAULT_SETTINGS } from '@core/quest/defaults';
import { TODAY } from '../../../../testing/builders/quest';
import { getByText } from '../../../../testing/dom';
import { toPlanEditorDays } from '../data/plan-editor.mappers';
import { PlanEditor } from './plan-editor';
import type { PlanMove } from './plan-editor.models';

describe('PlanEditor', () => {
  async function setup() {
    TestBed.configureTestingModule({ providers: [provideIonicAngular()] });
    const fixture = TestBed.createComponent(PlanEditor);
    fixture.componentRef.setInput('days', toPlanEditorDays(DEFAULT_SETTINGS.plan, TODAY));
    await fixture.whenStable();
    const moved = vi.fn<(move: PlanMove) => void>();
    fixture.componentInstance.moved.subscribe(moved);
    const group = (fixture.nativeElement as HTMLElement).querySelector('ion-reorder-group');
    if (!group) {
      throw new Error('No reorder group');
    }
    return { element: fixture.nativeElement as HTMLElement, group, moved };
  }

  function dragEnd(group: Element, from: number, to: number) {
    const complete = vi.fn<ReorderEndCustomEvent['detail']['complete']>();
    group.dispatchEvent(new CustomEvent('ionReorderEnd', { detail: { from, to, complete } }));
    return complete;
  }

  it('shows each day with its session', async () => {
    const { element } = await setup();

    expect(getByText(element, 'Chest & triceps')).toBeTruthy();
    expect(getByText(element, 'Sunday')).toBeTruthy();
  });

  it('reports a session dragged to another day and puts the rows back', async () => {
    const { group, moved } = await setup();

    const complete = dragEnd(group, 0, 2);

    expect(moved).toHaveBeenCalledExactlyOnceWith({ from: 'mon', to: 'wed' });
    expect(complete).toHaveBeenCalledExactlyOnceWith(false);
  });

  it('ignores a session dropped where it started', async () => {
    const { group, moved } = await setup();

    dragEnd(group, 3, 3);

    expect(moved).not.toHaveBeenCalled();
  });
});
