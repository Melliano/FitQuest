import { Component, input } from '@angular/core';
import type { LedgerSwatch } from './ledger.models';

/** One part of a share bar: its size against the others, and its colour. */
export interface SharePart {
  readonly id: string;
  /** Any positive number: parts are sized against their total. Zero hides the part. */
  readonly share: number;
  readonly swatch: LedgerSwatch;
}

/**
 * A bar split into coloured parts by size, like a stacked bar of where points came from. The
 * colours match a Ledger's swatches, so the rows below act as its key.
 *
 *   <app-share-bar label="Missions 2,990, bonuses 450" [parts]="vm.bar" />
 */
@Component({
  selector: 'app-share-bar',
  templateUrl: './share-bar.html',
  styleUrl: './share-bar.scss',
})
export class ShareBar {
  readonly parts = input.required<readonly SharePart[]>();
  /** Read out in place of the bar. */
  readonly label = input.required<string>();
}
