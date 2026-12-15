/** Which build is running, shown on Settings and sent with feedback. */
export interface BuildInfo {
  /** The day it was built, "2026-12-14", or "dev". */
  readonly date: string;
  /** The short commit it was built from, "e3168d2", or "dev". */
  readonly commit: string;
}
