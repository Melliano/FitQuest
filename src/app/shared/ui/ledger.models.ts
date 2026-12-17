/** The colours a ledger row's swatch can take, one per kind of points. */
export type LedgerSwatch = 'quest' | 'quest-line' | 'food' | 'warning' | 'muted';

/** What sits at the start of a row: a colour swatch, or a date ("TUE" over "15"). */
export type LedgerLead =
  | { readonly kind: 'swatch'; readonly swatch: LedgerSwatch }
  | { readonly kind: 'date'; readonly top: string; readonly bottom: string };

/** One line of a ledger: what it is, why, and its points, already worded. */
export interface LedgerRowVm {
  readonly id: string;
  readonly title: string;
  readonly detail?: string;
  /** "+260", "−800", "0". */
  readonly points: string;
  /** Earned points are green, spent ones orange. */
  readonly tone: 'earned' | 'spent' | 'plain';
  readonly lead?: LedgerLead;
  /** Where tapping it goes, relative to the screen showing it. Leave out for a row to read only. */
  readonly link?: string;
  readonly queryParams?: Readonly<Record<string, string>>;
  /** Read out in place of the title and detail, when the row says more than it shows. */
  readonly label?: string;
}
