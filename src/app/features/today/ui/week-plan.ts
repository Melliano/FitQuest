import { Component, computed, input, output, signal } from '@angular/core';
import type { Weekday } from '@shared/models/iso-date.models';
import type { PlanSwap, WeekPlanDayVm } from './week-plan.models';

/** How long a finger rests on a day before it lifts and can be dragged. */
const holdMs = 350;
/** Moving further than this before the hold ends is a scroll, not a drag. */
const slopPx = 10;
/** A drag ends with a click; one this soon after doesn't count as a tap. */
const clickAfterDragMs = 500;

interface Hold {
  readonly weekday: Weekday;
  readonly x: number;
  readonly y: number;
  readonly timer: ReturnType<typeof setTimeout>;
}

/**
 * The Mon–Sun strip on Today: each day's planned session, done days tinted, today solid.
 *
 * Hold a day and drag it onto another to swap their sessions. Tapping works too (and with a
 * keyboard): tap a day to pick it up, then another to drop it there. Days that can't move are
 * left out as drop targets.
 *
 * Fingers use touch events, not pointer events: iPhone Safari takes a pointer over for scrolling
 * (pointercancel) as soon as it moves, while a touchmove can still be stopped once a day is lifted.
 * A mouse uses pointer events.
 */
@Component({
  selector: 'app-week-plan',
  templateUrl: './week-plan.html',
  styleUrl: './week-plan.scss',
  host: {
    '(document:pointermove)': 'onPointerMove($event)',
    '(document:pointerup)': 'onPointerUp($event)',
    '(document:pointercancel)': 'onPointerCancel($event)',
  },
})
export class WeekPlan {
  readonly days = input.required<readonly WeekPlanDayVm[]>();

  readonly swap = output<PlanSwap>();

  /** The day picked up, by a hold or a tap. */
  private readonly $pickedState = signal<Weekday | undefined>(undefined);
  /** The day under the finger while dragging. */
  private readonly $overState = signal<Weekday | undefined>(undefined);
  private readonly $draggingState = signal(false);
  private hold: Hold | undefined;
  /** When the last drag ended, so the click that follows it isn't taken as a tap. */
  private dragEndedAt = Number.NEGATIVE_INFINITY;

  protected readonly $picked = this.$pickedState.asReadonly();
  protected readonly $over = this.$overState.asReadonly();
  protected readonly $dragging = this.$draggingState.asReadonly();
  protected readonly $pickedLabel = computed(() => {
    const picked = this.$pickedState();
    return this.days()
      .find((d) => d.weekday === picked)
      ?.session.toLowerCase();
  });

  protected onPointerDown(day: WeekPlanDayVm, event: PointerEvent): void {
    if (event.pointerType !== 'touch' && event.isPrimary) {
      this.startHold(day, event.clientX, event.clientY);
    }
  }

  protected onTouchStart(day: WeekPlanDayVm, event: TouchEvent): void {
    const touch = event.touches.length === 1 ? event.touches[0] : undefined;
    if (touch) {
      this.startHold(day, touch.clientX, touch.clientY);
    } else {
      this.cancel();
    }
  }

  protected onPointerMove(event: PointerEvent): void {
    if (event.pointerType !== 'touch') {
      this.move(event.clientX, event.clientY);
    }
  }

  /** Once a day is lifted, the finger drags it instead of scrolling the page. */
  protected onTouchMove(event: TouchEvent): void {
    const touch = event.touches[0];
    if (this.$draggingState() && event.cancelable) {
      event.preventDefault();
    }
    if (touch) {
      this.move(touch.clientX, touch.clientY);
    }
  }

  protected onPointerUp(event: PointerEvent): void {
    if (event.pointerType !== 'touch') {
      this.drop();
    }
  }

  protected onTouchEnd(): void {
    this.drop();
  }

  protected onClick(day: WeekPlanDayVm): void {
    if (performance.now() - this.dragEndedAt < clickAfterDragMs) {
      return;
    }
    const picked = this.$pickedState();
    if (picked === undefined) {
      this.$pickedState.set(day.weekday);
    } else if (picked === day.weekday) {
      this.$pickedState.set(undefined);
    } else {
      this.$pickedState.set(undefined);
      this.swap.emit({ from: picked, to: day.weekday });
    }
  }

  protected onPointerCancel(event: PointerEvent): void {
    if (event.pointerType !== 'touch') {
      this.cancel();
    }
  }

  /** The phone took the touch over (a call, a system gesture): drop everything. */
  protected onTouchCancel(): void {
    this.cancel();
  }

  private startHold(day: WeekPlanDayVm, x: number, y: number): void {
    this.cancelHold();
    if (!day.canMove) {
      return;
    }
    const timer = setTimeout(() => {
      this.lift(day.weekday);
    }, holdMs);
    this.hold = { weekday: day.weekday, x, y, timer };
  }

  private move(x: number, y: number): void {
    if (this.$draggingState()) {
      this.$overState.set(this.movableDayAt(x, y));
      return;
    }
    const hold = this.hold;
    if (hold !== undefined && Math.hypot(x - hold.x, y - hold.y) > slopPx) {
      this.cancelHold();
    }
  }

  private drop(): void {
    this.cancelHold();
    if (!this.$draggingState()) {
      return;
    }
    const from = this.$pickedState();
    const to = this.$overState();
    this.$draggingState.set(false);
    this.$overState.set(undefined);
    this.dragEndedAt = performance.now();
    if (from !== undefined && to !== undefined && to !== from) {
      this.$pickedState.set(undefined);
      this.swap.emit({ from, to });
    }
    // Dropped back where it started: it stays picked up, so a tap on another day moves it.
  }

  private cancel(): void {
    this.cancelHold();
    this.$draggingState.set(false);
    this.$overState.set(undefined);
    this.$pickedState.set(undefined);
  }

  private cancelHold(): void {
    if (this.hold !== undefined) {
      clearTimeout(this.hold.timer);
      this.hold = undefined;
    }
  }

  private lift(weekday: Weekday): void {
    this.hold = undefined;
    this.$pickedState.set(weekday);
    this.$overState.set(weekday);
    this.$draggingState.set(true);
  }

  private movableDayAt(x: number, y: number): Weekday | undefined {
    const element = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-weekday]');
    const weekday = element?.dataset['weekday'];
    return this.days().find((d) => d.canMove && d.weekday === weekday)?.weekday;
  }
}
