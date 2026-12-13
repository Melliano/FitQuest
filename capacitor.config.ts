import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  // Must match the App ID registered in the Apple Developer account (docs/ios.md).
  appId: 'uk.co.melliano.fitquest',
  appName: 'FitQuest',
  webDir: 'dist/fitquest/browser',
  ios: {
    // Content runs under the status bar; the Ionic header handles the safe area.
    contentInset: 'never',
  },
};

export default config;
