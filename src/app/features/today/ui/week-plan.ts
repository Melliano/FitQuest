import { Component, computed, input, output, signal } from '@angular/core';
import type { Weekday } from '@shared/models/iso-date.models';
import type { PlanSwap, WeekPlanDayVm } from './week-plan.models';

/** How long a finger rests on a day before it lifts and can be dragged. */
const holdMs = 350;
/** Moving further than this before the hold ends is a scroll, not a drag. */
const slopPx = 10;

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
 */
@Component({
  selector: 'app-week-plan',
  templateUrl: './week-plan.html',
  styleUrl: './week-plan.scss',
  host: {
    '(document:pointermove)': 'onPointerMove($event)',
    '(document:pointerup)': 'onPointerUp()',
    '(document:pointercancel)': 'onPointerCancel()',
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
  /** A drag ends with a click on the same day; this stops it counting as a tap. */
  private skipNextClick = false;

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
    if (!day.canMove || !event.isPrimary) {
      return;
    }
    this.cancelHold();
    const timer = setTimeout(() => {
      this.lift(day.weekday);
    }, holdMs);
    this.hold = { weekday: day.weekday, x: event.clientX, y: event.clientY, timer };
  }

  protected onPointerMove(event: PointerEvent): void {
    if (this.$draggingState()) {
      this.$overState.set(this.movableDayAt(event.clientX, event.clientY));
      return;
    }
    const hold = this.hold;
    if (hold !== undefined && Math.hypot(event.clientX - hold.x, event.clientY - hold.y) > slopPx) {
      this.cancelHold();
    }
  }

  /** Stops the page scrolling under a dragged day. */
  protected onTouchMove(event: TouchEvent): void {
    if (this.$draggingState()) {
      event.preventDefault();
    }
  }

  protected onPointerUp(): void {
    this.cancelHold();
    if (!this.$draggingState()) {
      return;
    }
    const from = this.$pickedState();
    const to = this.$overState();
    this.$draggingState.set(false);
    this.$overState.set(undefined);
    this.skipNextClick = true;
    if (from !== undefined && to !== undefined && to !== from) {
      this.$pickedState.set(undefined);
      this.swap.emit({ from, to });
    }
    // Dropped back where it started: it stays picked up, so a tap on another day moves it.
  }

  protected onClick(day: WeekPlanDayVm): void {
    if (this.skipNextClick) {
      this.skipNextClick = false;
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

  /** The phone took the touch over (a scroll, a call): drop everything. */
  protected onPointerCancel(): void {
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
