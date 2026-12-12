import { TestBed } from '@angular/core/testing';
import { getButton } from '../../../testing/dom';

import { SegmentedSwitch } from './segmented-switch';
import { type SegmentOption } from './segmented-switch.models';

const VIEWS: readonly SegmentOption[] = [
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
  { id: 'diary', label: 'Diary' },
];

describe('SegmentedSwitch', () => {
  async function setup(value = 'month') {
    const fixture = TestBed.createComponent(SegmentedSwitch);
    fixture.componentRef.setInput('options', VIEWS);
    fixture.componentRef.setInput('ariaLabel', 'Calendar view');
    fixture.componentRef.setInput('value', value);
    await fixture.whenStable();
    const chosen = vi.fn<(id: string) => void>();
    fixture.componentInstance.valueChange.subscribe(chosen);
    return { element: fixture.nativeElement as HTMLElement, chosen };
  }

  it('names the group for screen readers', async () => {
    const { element } = await setup();

    expect(element.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe(
      'Calendar view',
    );
  });

  it('marks only the chosen option as pressed', async () => {
    const { element } = await setup('month');

    expect(
      VIEWS.map(({ label }) => getButton(element, label).getAttribute('aria-pressed')),
    ).toEqual(['false', 'true', 'false']);
  });

  it('emits the id of another option when it is tapped', async () => {
    const { element, chosen } = await setup('month');

    getButton(element, 'Diary').click();

    expect(chosen).toHaveBeenCalledExactlyOnceWith('diary');
  });

  it('does not emit when the chosen option is tapped again', async () => {
    const { element, chosen } = await setup('month');

    getButton(element, 'Month').click();

    expect(chosen).not.toHaveBeenCalled();
  });
});
