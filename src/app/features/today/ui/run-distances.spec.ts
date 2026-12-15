import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { getByText } from '../../../../testing/dom';
import { RunDistances, type RunDistanceStep } from './run-distances';
import type { RunDistanceChange, RunDistanceRowVm, RunWeekVm } from './run-distances.models';

function aRow(overrides: Partial<RunDistanceRowVm> = {}): RunDistanceRowVm {
  return {
    index: 0,
    day: 'Sat 12 Dec',
    note: 'Today',
    value: '10 km',
    input: 10,
    isDone: false,
    isLocked: false,
    canShorten: true,
    label: 'Saturday 12 December, distance in km',
    ...overrides,
  };
}

function aWeek(rows: readonly RunDistanceRowVm[]): RunWeekVm {
  return {
    weekOf: '2026-12-07' as RunWeekVm['weekOf'],
    title: 'This week',
    dates: '7 Dec – 13 Dec',
    source: 'Set for this week',
    isOwn: true,
    unit: 'km',
    rows,
    total: '21 km',
    goalNote: 'Covers your weekly goal of 15 km',
    goalPercent: 100,
    isGoalCovered: true,
    canGoBack: false,
    canGoForward: true,
  };
}

function byLabel(root: HTMLElement, label: string): HTMLElement {
  const button = root.querySelector<HTMLElement>(`button[aria-label="${label}"]`);
  if (!button) {
    throw new Error(`No button "${label}".`);
  }
  return button;
}

describe('RunDistances', () => {
  async function setup(week: RunWeekVm) {
    TestBed.configureTestingModule({ providers: [provideIonicAngular()] });
    const fixture = TestBed.createComponent(RunDistances);
    fixture.componentRef.setInput('week', week);
    const steps: RunDistanceStep[] = [];
    const changes: RunDistanceChange[] = [];
    fixture.componentInstance.step.subscribe((s) => steps.push(s));
    fixture.componentInstance.distance.subscribe((c) => changes.push(c));
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, steps, changes };
  }

  it('steps a run longer or shorter', async () => {
    const { element, steps } = await setup(aWeek([aRow({ index: 2 })]));

    byLabel(element, 'Longer run on Sat 12 Dec').click();
    byLabel(element, 'Shorter run on Sat 12 Dec').click();

    expect(steps).toEqual([
      { index: 2, direction: 1 },
      { index: 2, direction: -1 },
    ]);
  });

  it('takes a typed distance, and an emptied field as any distance', async () => {
    const { element, changes } = await setup(aWeek([aRow()]));
    const field = element.querySelector<HTMLInputElement>('input');
    if (!field) {
      throw new Error('No distance field');
    }

    field.value = '12.5';
    field.dispatchEvent(new Event('change'));
    field.value = '';
    field.dispatchEvent(new Event('change'));

    expect(changes).toEqual([
      { index: 0, value: 12.5 },
      { index: 0, value: 0 },
    ]);
  });

  it('shows a run already done with what was run, and no way to change it', async () => {
    const { element } = await setup(
      aWeek([aRow({ isDone: true, isLocked: true, value: '5.2 km', note: 'Done · planned 5 km' })]),
    );

    expect(getByText(element, 'Done · planned 5 km')).toBeTruthy();
    expect(element.querySelector('input')).toBeNull();
  });

  it("can't go back before this week", async () => {
    const { element } = await setup(aWeek([]));

    expect(byLabel(element, 'Previous week').hasAttribute('disabled')).toBe(true);
    expect(getByText(element, "No runs in this week's plan.")).toBeTruthy();
  });
});
