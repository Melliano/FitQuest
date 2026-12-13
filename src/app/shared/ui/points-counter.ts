import { Component, computed, effect, input, linkedSignal, signal } from '@angular/core';
import { formatNumber, formatPoints } from '@shared/util/format';
import { prefersReducedMotion } from './motion';

/** How long the number takes to count to its new value. */
const countMs = 700;

/** A change to show as "+52" rising off the number, keyed so each one animates afresh. */
interface Delta {
  readonly key: number;
  readonly text: string;
  readonly isDown: boolean;
}

/**
 * A points total that counts up (or down) to its new value with a little bump, and floats the
 * change, "+52", off the top. The first value just shows: nothing counts when a screen opens.
 *
 *   <app-points-counter [value]="vm.balance" />
 */
@Component({
  selector: 'app-points-counter',
  templateUrl: './points-counter.html',
  styleUrl: './points-counter.scss',
})
export class PointsCounter {
  readonly value = input.required<number>();
  readonly unit = input('pts');

  /** The value it's counting from: the one before the latest change. */
  private readonly $change = linkedSignal<number, { from: number; to: number }>({
    source: this.value,
    computation: (to, previous) => ({ from: previous?.source ?? to, to }),
  });

  private readonly $shownState = signal<number | undefined>(undefined);
  protected readonly $shown = computed(() => formatNumber(this.$shownState() ?? this.value()));
  protected readonly $deltas = signal<readonly Delta[]>([]);
  protected readonly $bumping = signal(false);
  private nextKey = 0;

  protected readonly count = effect((onCleanup) => {
    const { from, to } = this.$change();
    if (from === to || prefersReducedMotion() || typeof requestAnimationFrame !== 'function') {
      this.$shownState.set(undefined);
      return;
    }
    this.$deltas.update((all) => [
      ...all,
      { key: this.nextKey++, text: formatPoints(to - from), isDown: to < from },
    ]);
    this.$bumping.set(true);
    let frame = 0;
    let started: number | undefined;
    const step = (now: number): void => {
      started ??= now;
      const progress = Math.min(1, (now - started) / countMs);
      const eased = 1 - (1 - progress) ** 3;
      this.$shownState.set(progress < 1 ? Math.round(from + (to - from) * eased) : undefined);
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      }
    };
    frame = requestAnimationFrame(step);
    onCleanup(() => {
      cancelAnimationFrame(frame);
    });
  });

  protected settle(event: AnimationEvent, key?: number): void {
    if (event.animationName === 'points-bump') {
      this.$bumping.set(false);
    } else if (key !== undefined) {
      this.$deltas.update((all) => all.filter((d) => d.key !== key));
    }
  }
}
