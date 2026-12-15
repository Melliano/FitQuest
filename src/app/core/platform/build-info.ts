/** Which build is running. The deploy workflow (.github/workflows/pages.yml) rewrites this file. */
import type { BuildInfo } from './build-info.models';

export const BUILD_INFO: BuildInfo = { date: 'dev', commit: 'dev' };
