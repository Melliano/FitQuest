import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Hold, HOLD_MS } from './hold';

@Component({
  imports: [Hold],
  template:
    '<button [appHold]="$on()" (held)="holds = holds + 1" (click)="taps = taps + 1">Run</button>',
})
class Holder {
  readonly $on = signal(true);
  holds = 0;
  taps = 0;
}

async function setup(): Promise<{
  host: Holder;
  button: HTMLButtonElement;
  settle: () => void;
}> {
  const fixture = TestBed.createComponent(Holder);
  await fixture.whenStable();
  vi.useFakeTimers();
  const button = (fixture.nativeElement as HTMLElement).querySelector('button');
  if (!button) {
    throw new Error('No button');
  }
  return {
    host: fixture.componentInstance,
    button,
    settle: () => {
      fixture.detectChanges();
    },
  };
}

function pointer(type: string, x = 10, y = 10): PointerEvent {
  return new PointerEvent(type, {
    pointerType: 'mouse',
    isPrimary: true,
    button: 0,
    clientX: x,
    clientY: y,
  });
}

describe('Hold', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('emits once the press lasts long enough, and swallows the click that ends it', async () => {
    const { host, button, settle } = await setup();

    button.dispatchEvent(pointer('pointerdown'));
    settle();
    expect(button.classList).toContain('holding');
    vi.advanceTimersByTime(HOLD_MS);
    button.dispatchEvent(pointer('pointerup'));
    button.click();
    settle();

    expect(host.holds).toBe(1);
    expect(host.taps).toBe(0);
    expect(button.classList).not.toContain('holding');
  });

  it('leaves a quick tap alone', async () => {
    const { host, button } = await setup();

    button.dispatchEvent(pointer('pointerdown'));
    vi.advanceTimersByTime(HOLD_MS / 2);
    button.dispatchEvent(pointer('pointerup'));
    button.click();
    vi.advanceTimersByTime(HOLD_MS);

    expect(host.holds).toBe(0);
    expect(host.taps).toBe(1);
  });

  it('gives up when the finger moves, as in a scroll', async () => {
    const { host, button } = await setup();

    button.dispatchEvent(pointer('pointerdown'));
    button.dispatchEvent(pointer('pointermove', 10, 40));
    vi.advanceTimersByTime(HOLD_MS);

    expect(host.holds).toBe(0);
  });

  it('does nothing when turned off', async () => {
    const { host, button, settle } = await setup();
    host.$on.set(false);
    settle();

    button.dispatchEvent(pointer('pointerdown'));
    vi.advanceTimersByTime(HOLD_MS);
    button.click();

    expect(host.holds).toBe(0);
    expect(host.taps).toBe(1);
    expect(button.classList).not.toContain('holdable');
  });
});
