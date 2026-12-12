import { Component, computed, input } from '@angular/core';
import type { CalorieRingVm } from './calorie-ring.models';

const RADIUS = 76;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** The ring on Calories: today's total against the goal, in green (orange once over). */
@Component({
  selector: 'app-calorie-ring',
  templateUrl: './calorie-ring.html',
  styleUrl: './calorie-ring.scss',
})
export class CalorieRing {
  readonly ring = input.required<CalorieRingVm>();

  protected readonly radius = RADIUS;
  protected readonly $dash = computed(
    () => `${((this.ring().percent / 100) * CIRCUMFERENCE).toFixed(1)} ${CIRCUMFERENCE.toFixed(1)}`,
  );
}
