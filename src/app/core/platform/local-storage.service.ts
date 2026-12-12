import { Injectable } from '@angular/core';

/**
 * The browser's local storage, the only place FitQuest keeps data for now (single person, no
 * server). Values come back as `unknown`: callers parse them at the boundary (§7.3).
 * Swap this for a Capacitor Preferences or API-backed service later without touching features.
 */
@Injectable({ providedIn: 'root' })
export class LocalStorageService {
  read(key: string): unknown {
    const text = localStorage.getItem(key);
    if (text === null) {
      return undefined;
    }
    try {
      const value: unknown = JSON.parse(text);
      return value;
    } catch {
      // Not JSON: treat it as unreadable rather than crash. The caller falls back to defaults.
      return undefined;
    }
  }

  write(key: string, value: unknown): void {
    localStorage.setItem(key, JSON.stringify(value));
  }
}
