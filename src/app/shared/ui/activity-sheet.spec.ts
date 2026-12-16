import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { getButton, getByText } from '../../../testing/dom';
import { ActivitySheet } from './activity-sheet';
import type { ActivityGroupVm } from './activity-sheet.models';

describe('ActivitySheet', () => {
  const groups: readonly ActivityGroupVm[] = [
    {
      id: 'timed',
      title: 'Mind & body',
      choices: [{ id: 'yoga', label: 'Yoga', detail: '+60 at 30 min', icon: '' }],
    },
  ];

  async function setup() {
    TestBed.configureTestingModule({ providers: [provideIonicAngular()] });
    const fixture = TestBed.createComponent(ActivitySheet);
    fixture.componentRef.setInput('title', 'Add a session');
    fixture.componentRef.setInput('note', 'Fri 18 Dec');
    fixture.componentRef.setInput('groups', groups);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  it('lists the activities in their groups, with the note', async () => {
    const { element } = await setup();

    expect(getByText(element, 'Add a session')).toBeTruthy();
    expect(getByText(element, 'Fri 18 Dec')).toBeTruthy();
    expect(getByText(element, 'Mind & body')).toBeTruthy();
    expect(getByText(element, '+60 at 30 min')).toBeTruthy();
  });

  it('says which activity was picked, or that it was cancelled', async () => {
    const { fixture, element } = await setup();
    const picked: string[] = [];
    const dismiss = vi.fn<() => void>();
    fixture.componentInstance.pick.subscribe((id) => picked.push(id));
    fixture.componentInstance.dismiss.subscribe(dismiss);

    getByText(element, 'Yoga').closest('button')?.click();
    getButton(element, 'Cancel').click();

    expect(picked).toEqual(['yoga']);
    expect(dismiss).toHaveBeenCalledOnce();
  });
});
