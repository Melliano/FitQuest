import { TestBed } from '@angular/core/testing';
import type { Weekday } from '@shared/models/iso-date.models';
import { WeekPlan } from './week-plan';
import type { PlanSwap, WeekPlanDayVm } from './week-plan.models';

function aDay(weekday: Weekday, canMove = true): WeekPlanDayVm {
  return {
    date: `2026-12-1${String(['mon', 'tue', 'wed'].indexOf(weekday) + 4)}`,
    weekday,
    letter: weekday.slice(0, 1).toUpperCase(),
    tag: weekday,
    distance: undefined,
    session: weekday,
    state: 'upcoming',
    description: weekday,
    canMove,
  };
}

/** A one-finger touch event at the middle of `target`, as an iPhone sends it. */
function touch(type: string, target: HTMLElement, fingers = 1, clientY = 10): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  const point = { clientX: 10, clientY, target };
  Object.defineProperty(event, 'touches', {
    value: type === 'touchend' ? [] : Array.from({ length: fingers }, () => point),
  });
  return event;
}

describe('WeekPlan', () => {
  async function setup() {
    const fixture = TestBed.createComponent(WeekPlan);
    fixture.componentRef.setInput('days', [aDay('mon', false), aDay('tue'), aDay('wed')]);
    await fixture.whenStable();
    vi.useFakeTimers();
    const root = fixture.nativeElement as HTMLElement;
    const swaps = vi.fn<(swap: PlanSwap) => void>();
    const opens = vi.fn<(weekday: Weekday) => void>();
    fixture.componentInstance.swap.subscribe(swaps);
    fixture.componentInstance.open.subscribe(opens);
    const button = (weekday: Weekday): HTMLElement => {
      const found = root.querySelector<HTMLElement>(`button[data-weekday="${weekday}"]`);
      if (!found) {
        throw new Error(`No ${weekday} button`);
      }
      return found;
    };
    return { fixture, root, swaps, opens, button };
  }

  /** jsdom has no layout, so say which element is under the finger. */
  function pointAt(element: Element): void {
    Object.defineProperty(document, 'elementFromPoint', {
      value: () => element,
      configurable: true,
    });
  }

  afterEach(() => {
    Reflect.deleteProperty(document, 'elementFromPoint');
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('drags a held day onto another with a finger, without scrolling the page', async () => {
    const { fixture, swaps, button } = await setup();
    pointAt(button('wed'));

    button('tue').dispatchEvent(touch('touchstart', button('tue')));
    vi.advanceTimersByTime(400);
    fixture.detectChanges();
    const move = touch('touchmove', button('tue'));
    button('tue').dispatchEvent(move);
    fixture.detectChanges();
    expect(button('wed').classList.contains('over')).toBe(true);
    button('tue').dispatchEvent(touch('touchend', button('tue')));

    expect(move.defaultPrevented).toBe(true);
    expect(swaps).toHaveBeenCalledExactlyOnceWith({ from: 'tue', to: 'wed' });
  });

  it('lets the page scroll when the finger moves before the hold', async () => {
    const { button, swaps } = await setup();
    const far = touch('touchmove', button('tue'), 1, 80);

    button('tue').dispatchEvent(touch('touchstart', button('tue')));
    button('tue').dispatchEvent(far);
    vi.advanceTimersByTime(400);
    button('tue').dispatchEvent(touch('touchend', button('tue')));

    expect(far.defaultPrevented).toBe(false);
    expect(button('tue').classList.contains('picked')).toBe(false);
    expect(swaps).not.toHaveBeenCalled();
  });

  it('ignores the click a drag ends with, but not the next tap', async () => {
    const { swaps, opens, button } = await setup();
    pointAt(button('wed'));
    vi.spyOn(performance, 'now').mockReturnValue(1000);

    button('tue').dispatchEvent(touch('touchstart', button('tue')));
    vi.advanceTimersByTime(400);
    button('tue').dispatchEvent(touch('touchmove', button('tue')));
    button('tue').dispatchEvent(touch('touchend', button('tue')));
    button('wed').click();
    expect(opens).not.toHaveBeenCalled();

    vi.spyOn(performance, 'now').mockReturnValue(2000);
    button('wed').click();

    expect(swaps).toHaveBeenCalledOnce();
    expect(opens).toHaveBeenCalledExactlyOnceWith('wed');
  });

  it('opens a day tapped, to change it', async () => {
    const { opens, button } = await setup();

    button('tue').click();

    expect(opens).toHaveBeenCalledExactlyOnceWith('tue');
  });

  it('doesn’t lift a day that can’t move', async () => {
    const { root } = await setup();
    const monday = root.querySelector('[aria-label="mon"]');

    expect(monday?.tagName).toBe('DIV');
  });
});
