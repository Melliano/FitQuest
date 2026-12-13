import { TestBed } from '@angular/core/testing';
import { day } from '../../../testing/builders/quest';
import { DayPicker } from './day-picker';
import type { DayPickerDayVm } from './day-picker.models';

describe('DayPicker', () => {
  const days: DayPickerDayVm[] = [
    {
      date: day('2026-12-11'),
      label: 'F',
      number: '11',
      state: 'missing',
      description: 'Friday 11 December, not logged',
    },
    {
      date: day('2026-12-12'),
      label: 'Today',
      number: '12',
      state: 'open',
      description: 'Today, Saturday 12 December, not logged',
    },
  ];

  async function setup() {
    const fixture = TestBed.createComponent(DayPicker);
    fixture.componentRef.setInput('label', 'Day to log');
    fixture.componentRef.setInput('days', days);
    fixture.componentRef.setInput('selected', day('2026-12-12'));
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  it('marks the chosen day and names each day for screen readers', async () => {
    const { element } = await setup();
    const buttons = [...element.querySelectorAll('button')];

    expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
    expect(buttons[0]?.getAttribute('aria-label')).toBe('Friday 11 December, not logged');
    expect(buttons[0]?.classList).toContain('missing');
  });

  it('emits the day tapped', async () => {
    const { fixture, element } = await setup();
    const picked: string[] = [];
    fixture.componentInstance.pick.subscribe((d) => picked.push(d));

    element.querySelector('button')?.click();

    expect(picked).toEqual(['2026-12-11']);
  });
});
