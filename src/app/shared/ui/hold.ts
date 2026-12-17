import {
  booleanAttribute,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

/** How long a finger rests on the element before it counts as a hold. */
export const HOLD_MS = 500;
/** Moving further than this before the hold ends is a scroll, not a hold. */
const slopPx = 10;

interface Press {
  readonly x: number;
  readonly y: number;
  readonly timer: ReturnType<typeof setTimeout>;
}

/**
 * Press and hold an element to do something else than a tap does, such as holding a mission to
 * swap it. The element gets the `holdable` class (style it so a long press doesn't select text or
 * preview a link) and, while the finger is down, `holding`, so it can shrink a touch;
 * once the hold fires, `held` emits and the click that ends it is swallowed, so a link underneath
 * doesn't open too. `[appHold]="false"` turns it off.
 *
 *   <a routerLink="/today/log" [appHold]="mission.canSwap" (held)="swap()">…</a>
 *
 * Fingers use touch events, not pointer events: iPhone Safari cancels a pointer that starts to
 * scroll, while a touch keeps reporting. A mouse uses pointer events.
 */
@Directive({
  selector: '[appHold]',
  host: {
    '[class.holdable]': 'enabled()',
    '[class.holding]': '$pressing()',
    '(pointerdown)': 'onPointerDown($event)',
    '(pointermove)': 'onPointerMove($event)',
    '(pointerup)': 'onPointerEnd($event)',
    '(pointercancel)': 'onPointerEnd($event)',
    '(pointerleave)': 'onPointerEnd($event)',
    '(touchstart)': 'onTouchStart($event)',
    '(touchmove)': 'onTouchMove($event)',
    '(touchend)': 'release()',
    '(touchcancel)': 'release()',
    '(contextmenu)': 'onContextMenu($event)',
  },
})
export class Hold {
  readonly enabled = input(true, { alias: 'appHold', transform: booleanAttribute });

  readonly held = output();

  private readonly $pressingState = signal(false);
  protected readonly $pressing = this.$pressingState.asReadonly();
  private press: Press | undefined;
  /** Set once a hold fires, so the click at the end of it is swallowed. */
  private swallowClick = false;

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // Capture, so this runs before a routerLink or click handler on the same element.
    const onClick = (event: MouseEvent): void => {
      if (this.swallowClick) {
        this.swallowClick = false;
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    element.addEventListener('click', onClick, { capture: true });
    inject(DestroyRef).onDestroy(() => {
      this.release();
      element.removeEventListener('click', onClick, { capture: true });
    });
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.pointerType !== 'touch' && event.isPrimary && event.button === 0) {
      this.start(event.clientX, event.clientY);
    }
  }

  protected onPointerMove(event: PointerEvent): void {
    if (event.pointerType !== 'touch') {
      this.move(event.clientX, event.clientY);
    }
  }

  protected onPointerEnd(event: PointerEvent): void {
    if (event.pointerType !== 'touch') {
      this.release();
    }
  }

  protected onTouchStart(event: TouchEvent): void {
    const touch = event.touches.length === 1 ? event.touches[0] : undefined;
    if (touch) {
      this.start(touch.clientX, touch.clientY);
    } else {
      this.release();
    }
  }

  protected onTouchMove(event: TouchEvent): void {
    const touch = event.touches[0];
    if (touch) {
      this.move(touch.clientX, touch.clientY);
    }
  }

  /** A long press with a mouse, or on Android, opens the browser's menu: not on a holdable. */
  protected onContextMenu(event: Event): void {
    if (this.enabled()) {
      event.preventDefault();
    }
  }

  protected release(): void {
    if (this.press !== undefined) {
      clearTimeout(this.press.timer);
      this.press = undefined;
    }
    this.$pressingState.set(false);
  }

  private start(x: number, y: number): void {
    this.release();
    this.swallowClick = false;
    if (!this.enabled()) {
      return;
    }
    const timer = setTimeout(() => {
      this.release();
      this.swallowClick = true;
      this.held.emit();
    }, HOLD_MS);
    this.press = { x, y, timer };
    this.$pressingState.set(true);
  }

  private move(x: number, y: number): void {
    const press = this.press;
    if (press !== undefined && Math.hypot(x - press.x, y - press.y) > slopPx) {
      this.release();
    }
  }
}
