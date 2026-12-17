import { Component, computed, ElementRef, inject, output, signal } from '@angular/core';

/** A swipe further than this share of the width sends the content away. */
const AWAY_SHARE = 0.35;
/** Moving this far sideways before up or down makes it a swipe rather than a scroll. */
const SLOP_PX = 8;

interface Drag {
  readonly x: number;
  readonly y: number;
  readonly isSideways: boolean | undefined;
}

/**
 * Wraps a card that can be swiped left or right to send it away, like a notification. It follows
 * the finger, springs back if let go early, and emits `away` once swiped far enough. Give the card
 * a close button too, for keyboards and screen readers.
 *
 *   <app-swipe-away (away)="dismiss()"><div class="card">…</div></app-swipe-away>
 */
@Component({
  selector: 'app-swipe-away',
  templateUrl: './swipe-away.html',
  styleUrl: './swipe-away.scss',
  host: {
    '[style.--swipe-x]': '$offsetPx()',
    '[class.dragging]': '$isDragging()',
    '(touchstart)': 'start($event)',
    '(touchmove)': 'move($event)',
    '(touchend)': 'end()',
    '(touchcancel)': 'cancel()',
  },
})
export class SwipeAway {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly away = output();

  private drag: Drag | undefined;
  private readonly $offset = signal(0);
  private readonly $isDraggingState = signal(false);
  protected readonly $isDragging = this.$isDraggingState.asReadonly();
  protected readonly $offsetPx = computed(() => `${this.$offset()}px`);

  protected start(event: TouchEvent): void {
    const touch = event.touches.length === 1 ? event.touches[0] : undefined;
    this.drag = touch ? { x: touch.clientX, y: touch.clientY, isSideways: undefined } : undefined;
  }

  protected move(event: TouchEvent): void {
    const touch = event.touches[0];
    const drag = this.drag;
    if (!touch || !drag) {
      return;
    }
    const dx = touch.clientX - drag.x;
    const dy = touch.clientY - drag.y;
    if (drag.isSideways === undefined) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SLOP_PX) {
        return;
      }
      this.drag = { ...drag, isSideways: Math.abs(dx) > Math.abs(dy) };
    }
    if (this.drag?.isSideways !== true) {
      return;
    }
    if (event.cancelable) {
      event.preventDefault();
    }
    this.$isDraggingState.set(true);
    this.$offset.set(dx);
  }

  protected end(): void {
    const width = this.host.nativeElement.offsetWidth;
    const offset = this.$offset();
    this.drag = undefined;
    this.$isDraggingState.set(false);
    if (width > 0 && Math.abs(offset) > width * AWAY_SHARE) {
      this.$offset.set(Math.sign(offset) * width);
      this.away.emit();
      return;
    }
    this.$offset.set(0);
  }

  protected cancel(): void {
    this.drag = undefined;
    this.$isDraggingState.set(false);
    this.$offset.set(0);
  }
}
