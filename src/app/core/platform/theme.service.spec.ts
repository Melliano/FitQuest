import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { Theme } from '@core/models/quest.models';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  afterEach(() => {
    document.documentElement.classList.remove('light', 'dark');
  });

  it('sets the class on <html> and follows changes', () => {
    const $theme = signal<Theme>('dark');
    TestBed.inject(ThemeService).follow($theme);
    TestBed.tick();

    expect(document.documentElement.classList.contains('dark')).toBe(true);

    $theme.set('system');
    TestBed.tick();

    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(document.documentElement.classList.contains('light')).toBe(false);
  });
});
