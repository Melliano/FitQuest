/** A link row under "Goals and plan" or "Lifting". */
export interface SettingsLinkVm {
  readonly label: string;
  readonly value: string;
  readonly link: string;
}

/** The Settings page. */
export interface SettingsVm {
  readonly bodyWeight: string;
  readonly lifts: string;
  readonly distance: string;
  readonly theme: string;
  readonly sounds: boolean;
  readonly vibration: boolean;
  /** "Example: 84.6 kg · bench 72.5 kg · 5.2 km run." */
  readonly example: string;
  readonly links: readonly SettingsLinkVm[];
}

/** A row under "Help us improve": opens a prefilled GitHub issue form. */
export interface FeedbackLinkVm {
  readonly label: string;
  readonly note: string;
  readonly href: string;
}
