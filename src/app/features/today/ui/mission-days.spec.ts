import { TestBed } from '@angular/core/testing';
import { day } from '../../../../testing/builders/quest';
import { MissionDays } from './mission-days';
import type { MissionDayVm } from './mission-days.models';

function aDay(date: string, overrides: Partial<MissionDayVm> = {}): MissionDayVm {
  return {
    date: day(date),
    letter: 'T',
    number: date.slice(8),
    percent: 33,
    missedPercent: 0,
    isComplete: false,
    isOpen: false,
    isToday: false,
    description: `Day ${date}`,
    ...overrides,
  };
}

describe('MissionDays', () => {
  async function setup() {
    const fixture = TestBed.createComponent(MissionDays);
    fixture.componentRef.setInput('days', [
      aDay('2026-12-11', { isOpen: true }),
      aDay('2026-12-12', { isToday: true }),
    ]);
    fixture.componentRef.setInput('selected', day('2026-12-12'));
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const button = (label: string): HTMLElement => {
      const found = root.querySelector<HTMLElement>(`button[aria-label="${label}"]`);
      if (!found) {
        throw new Error(`No day "${label}".`);
      }
      return found;
    };
    return { fixture, root, button };
  }

  it('marks the day shown and a day with something open', async () => {
    const { button } = await setup();

    expect(button('Day 2026-12-12').getAttribute('aria-pressed')).toBe('true');
    expect(button('Day 2026-12-11').classList).toContain('open');
    expect(button('Day 2026-12-11').querySelector('.arc')?.getAttribute('stroke-dasharray')).toBe(
      '33 100',
    );
  });

  it('shows a missed part of the ring after the done part', async () => {
    const fixture = TestBed.createComponent(MissionDays);
    fixture.componentRef.setInput('days', [aDay('2026-12-18', { percent: 50, missedPercent: 25 })]);
    fixture.componentRef.setInput('selected', day('2026-12-18'));
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('.missed')?.getAttribute('stroke-dasharray')).toBe('0 50 25 100');
  });

  it('picks a day when it is tapped', async () => {
    const { fixture, button } = await setup();
    const picked = vi.fn<(date: string) => void>();
    fixture.componentInstance.pick.subscribe(picked);

    button('Day 2026-12-11').click();

    expect(picked).toHaveBeenCalledExactlyOnceWith('2026-12-11');
  });
});
