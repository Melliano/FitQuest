import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { aQuest, weighIn } from '../../../testing/builders/quest';
import { createQuestStoreMock, provideQuestStoreMock } from './quest.store.mock';
import { notSetUpGuard, setUpGuard } from './setup.guard';

describe('set-up guards', () => {
  function run(guard: typeof setUpGuard, data = aQuest()): string {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideQuestStoreMock(createQuestStoreMock(data))],
    });
    return String(TestBed.runInInjectionContext(guard));
  }

  const setUp = aQuest({ weighIns: [weighIn('2026-12-12', 92.4)] });

  it('sends a new install to the welcome screen', () => {
    expect(run(setUpGuard)).toBe('/welcome');
  });

  it('lets the app open once there is a weight', () => {
    expect(run(setUpGuard, setUp)).toBe('true');
  });

  it('keeps the welcome screen away once set up', () => {
    expect(run(notSetUpGuard, setUp)).toBe('/today');
  });

  it('shows the welcome screen to a new install', () => {
    expect(run(notSetUpGuard)).toBe('true');
  });
});
