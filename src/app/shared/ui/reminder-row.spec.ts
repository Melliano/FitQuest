import { TestBed } from '@angular/core/testing';
import { ReminderRow } from './reminder-row';

describe('ReminderRow', () => {
  async function setup(on = true) {
    const fixture = TestBed.createComponent(ReminderRow);
    fixture.componentRef.setInput('label', 'Calories');
    fixture.componentRef.setInput('detail', 'End of the day');
    fixture.componentRef.setInput('on', on);
    fixture.componentRef.setInput('time', '21:30');
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const time = root.querySelector<HTMLInputElement>('input[aria-label="Calories time"]');
    const toggle = root.querySelector('ion-toggle');
    return { fixture, root, time, toggle };
  }

  it('shows the time, muted while off', async () => {
    const { time } = await setup(false);

    expect(time?.value).toBe('21:30');
    expect(time?.classList.contains('off')).toBe(true);
  });

  it('emits a new time', async () => {
    const { fixture, time } = await setup();
    const changed = vi.fn<(time: string) => void>();
    fixture.componentInstance.timeChange.subscribe(changed);

    if (time) {
      time.value = '22:15';
      time.dispatchEvent(new Event('change'));
    }

    expect(changed).toHaveBeenCalledExactlyOnceWith('22:15');
  });

  it('emits when switched', async () => {
    const { fixture, toggle } = await setup();
    const switched = vi.fn<(on: boolean) => void>();
    fixture.componentInstance.switched.subscribe(switched);

    toggle?.dispatchEvent(new CustomEvent('ionChange', { detail: { checked: false } }));

    expect(switched).toHaveBeenCalledExactlyOnceWith(false);
  });
});
