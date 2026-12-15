import { describeForFeedback, toFeedbackLinks, type FeedbackContext } from './feedback-links';

describe('feedback links', () => {
  const context: FeedbackContext = {
    build: { date: '2026-12-14', commit: 'e3168d2' },
    device: { app: 'Home Screen web app', screen: '390 × 844', userAgent: 'iPhone Safari' },
    theme: 'dark',
    units: { bodyWeight: 'st', lifts: 'kg', distance: 'mi' },
  };

  it('describes the build, phone and settings, one fact a line', () => {
    expect(describeForFeedback(context)).toBe(
      [
        'Build: 2026-12-14 · e3168d2',
        'App: Home Screen web app',
        'Screen: 390 × 844',
        'Theme: dark',
        'Units: st body weight · kg lifts · mi',
        'Browser: iPhone Safari',
      ].join('\n'),
    );
  });

  it('opens the bug form and the idea form with the details filled in', () => {
    const [bug, idea] = toFeedbackLinks(context);
    const bugUrl = new URL(bug?.href ?? '');
    const ideaUrl = new URL(idea?.href ?? '');

    expect(bug?.label).toBe('Report a problem');
    expect(bugUrl.origin + bugUrl.pathname).toBe('https://github.com/Melliano/FitQuest/issues/new');
    expect(bugUrl.searchParams.get('template')).toBe('bug.yml');
    expect(bugUrl.searchParams.get('device')).toBe(describeForFeedback(context));
    expect(idea?.label).toBe('Suggest an idea');
    expect(ideaUrl.searchParams.get('template')).toBe('idea.yml');
  });
});
