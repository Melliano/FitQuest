import { TestBed } from '@angular/core/testing';
import { SwipeAway } from './swipe-away';

/** A one-finger touch event at `x`, as an iPhone sends it. */
function touch(type: string, x: number, y = 10): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'touches', {
    value: type === 'touchend' ? [] : [{ clientX: x, clientY: y }],
  });
  return event;
}

describe('SwipeAway', () => {
  async function setup() {
    const fixture = TestBed.createComponent(SwipeAway);
    const host = fixture.nativeElement as HTMLElement;
    Object.defineProperty(host, 'offsetWidth', { value: 300 });
    const away = vi.fn<() => void>();
    fixture.componentInstance.away.subscribe(away);
    await fixture.whenStable();
    return { fixture, host, away };
  }

  it('goes away when swiped far enough sideways, without scrolling the page', async () => {
    const { fixture, host, away } = await setup();

    host.dispatchEvent(touch('touchstart', 200));
    const move = touch('touchmove', 40);
    host.dispatchEvent(move);
    fixture.detectChanges();
    expect(host.style.getPropertyValue('--swipe-x')).toBe('-160px');
    host.dispatchEvent(touch('touchend', 40));

    expect(move.defaultPrevented).toBe(true);
    expect(away).toHaveBeenCalledOnce();
  });

  it('springs back from a short swipe, and lets an up-and-down move scroll', async () => {
    const { fixture, host, away } = await setup();

    host.dispatchEvent(touch('touchstart', 200));
    host.dispatchEvent(touch('touchmove', 150));
    host.dispatchEvent(touch('touchend', 150));
    host.dispatchEvent(touch('touchstart', 200, 10));
    const scroll = touch('touchmove', 202, 80);
    host.dispatchEvent(scroll);
    fixture.detectChanges();

    expect(away).not.toHaveBeenCalled();
    expect(scroll.defaultPrevented).toBe(false);
    expect(host.style.getPropertyValue('--swipe-x')).toBe('0px');
  });
});
