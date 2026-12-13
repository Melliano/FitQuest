/** What the welcome form holds: weights as typed, in kg or pounds. */
export interface WelcomeFormValue {
  readonly current: number | null;
  readonly goal: number | null;
}

/** The welcome form, read back in kg as it's saved. */
export interface WelcomeWeights {
  readonly currentKg: number;
  readonly goalKg: number;
}
