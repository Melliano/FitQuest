import type { UnitSettings, Theme } from '@core/models/quest.models';
import type { BuildInfo } from '@core/platform/build-info.models';
import type { DeviceInfo } from '@core/platform/device-info.service';
import type { FeedbackLinkVm } from './settings.models';

/** Where reports go: issue forms in .github/ISSUE_TEMPLATE. */
const NEW_ISSUE = 'https://github.com/Melliano/FitQuest/issues/new';

/** Everything a report says about the app and phone. Never the person's logged data. */
export interface FeedbackContext {
  readonly build: BuildInfo;
  readonly device: DeviceInfo;
  readonly theme: Theme;
  readonly units: UnitSettings;
}

/** "Build: 2026-12-14 · e3168d2 / App: Browser / …", one fact a line. */
export function describeForFeedback({ build, device, theme, units }: FeedbackContext): string {
  return [
    `Build: ${build.date} · ${build.commit}`,
    `App: ${device.app}`,
    `Screen: ${device.screen}`,
    `Theme: ${theme}`,
    `Units: ${units.bodyWeight} body weight · ${units.lifts} lifts · ${units.distance}`,
    `Browser: ${device.userAgent}`,
  ].join('\n');
}

function issueUrl(template: string, device: string): string {
  const query = new URLSearchParams({ template, device });
  return `${NEW_ISSUE}?${query.toString()}`;
}

/** The two rows under "Help us improve", each opening a GitHub issue form with the details filled in. */
export function toFeedbackLinks(context: FeedbackContext): readonly FeedbackLinkVm[] {
  const device = describeForFeedback(context);
  return [
    {
      label: 'Report a problem',
      note: 'Something broken or wrong',
      href: issueUrl('bug.yml', device),
    },
    {
      label: 'Suggest an idea',
      note: "Something you'd like FitQuest to do",
      href: issueUrl('idea.yml', device),
    },
  ];
}
