import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';

/**
 * Where FitQuest keeps its data on the device. In the iOS app this is native storage
 * (Capacitor Preferences, backed by UserDefaults), which iOS doesn't clear the way it can clear a
 * web view's local storage. In a browser Preferences falls back to local storage.
 * Values come back as `unknown`: callers parse them at the boundary (§7.3).
 */
@Injectable({ providedIn: 'root' })
export class StorageService {
  async read(key: string): Promise<unknown> {
    const { value } = await Preferences.get({ key });
    const text = value ?? this.readFromBeforePreferences(key);
    if (text === null) {
      return undefined;
    }
    try {
      const parsed: unknown = JSON.parse(text);
      return parsed;
    } catch {
      // Not JSON: treat it as unreadable rather than crash. The caller falls back to defaults.
      return undefined;
    }
  }

  async write(key: string, value: unknown): Promise<void> {
    await Preferences.set({ key, value: JSON.stringify(value) });
  }

  /**
   * Asks the browser not to clear FitQuest's data when the device runs low on space. Browsers
   * may say no; that's fine, it only lowers the risk. Native storage doesn't need it.
   */
  async requestPersistence(): Promise<boolean> {
    if (!('storage' in navigator) || typeof navigator.storage.persist !== 'function') {
      return false;
    }
    try {
      return await navigator.storage.persist();
    } catch {
      return false;
    }
  }

  /** Data a browser saved before FitQuest used Preferences. The next write moves it over. */
  private readFromBeforePreferences(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }
}
