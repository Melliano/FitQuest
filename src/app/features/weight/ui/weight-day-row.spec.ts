import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { day } from '../../../../testing/builders/quest';
import { getByText } from '../../../../testing/dom';
import { WeightDayRow } from './weight-day-row';
import type { DayRowVm } from './weight-day-row.models';

const SATURDAY: DayRowVm = {
  key: day('2026-12-12'),
  weekday: 'Today',
  date: '12 Dec',
  weight: '84.4',
  change: '−0.8',
  isGain: false,
  trend: 'trend 84.8',
  isLow: true,
  unit: 'kg',
  label: 'Saturday 12 December, 84.4 kg, down 0.8, a new low, tap to fix',
  canFix: true,
  input: 84.4,
};

describe('WeightDayRow', () => {
  async function setup(row: DayRowVm) {
    TestBed.configureTestingModule({ providers: [provideIonicAngular()] });
    const fixture = TestBed.createComponent(WeightDayRow);
    fixture.componentRef.setInput('day', row);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  it('shows the weigh-in with its Low badge, and asks to fix it when tapped', async () => {
    const { fixture, element } = await setup(SATURDAY);
    const fixed: DayRowVm[] = [];
    fixture.componentInstance.fix.subscribe((row) => fixed.push(row));

    expect(getByText(element, 'Low')).toBeTruthy();
    element.querySelector('button')?.click();

    expect(fixed).toEqual([SATURDAY]);
  });

  it('is not a button once the day is too old to fix', async () => {
    const { element } = await setup({ ...SATURDAY, canFix: false });

    expect(element.querySelector('button')).toBeNull();
  });

  it('shows a skipped day as a thin line', async () => {
    const { element } = await setup({ ...SATURDAY, weight: undefined, canFix: false });

    expect(getByText(element, 'no weigh-in')).toBeTruthy();
  });
});
