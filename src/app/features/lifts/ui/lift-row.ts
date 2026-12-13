import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { LiftRowVm } from '../data/lifts.models';

/** One exercise on My lifts: its name and target, best and trend. Links to the exercise. */
@Component({
  selector: 'app-lift-row',
  imports: [RouterLink],
  templateUrl: './lift-row.html',
  styleUrl: './lift-row.scss',
})
export class LiftRow {
  readonly lift = input.required<LiftRowVm>();
}
