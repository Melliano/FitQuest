export interface TreatRowVm {
  readonly id: string;
  readonly title: string;
  /** "Redeem 800" when ready, "3,000" when not. */
  readonly cost: string;
  readonly isReady: boolean;
  readonly percent: number;
  /** "Ready to cash in", "550 pts to go". */
  readonly detail: string;
}
