import { TestBed } from '@angular/core/testing';
import { StorageService } from './storage.service';

// Runs Capacitor Preferences' web version, which keeps values in the test DOM's local storage.
describe('StorageService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('reads back what it wrote', async () => {
    const storage = TestBed.inject(StorageService);

    await storage.write('fitquest', { version: 2, data: { a: 1 } });

    expect(await storage.read('fitquest')).toEqual({ version: 2, data: { a: 1 } });
  });

  it('finds data saved before FitQuest used Preferences', async () => {
    localStorage.setItem('fitquest', '{"version":1}');

    expect(await TestBed.inject(StorageService).read('fitquest')).toEqual({ version: 1 });
  });

  it('treats text that is not JSON as nothing saved', async () => {
    localStorage.setItem('fitquest', 'not json');

    expect(await TestBed.inject(StorageService).read('fitquest')).toBeUndefined();
  });
});
