import { parseDistanceUnit, parseLiftUnit, parseTheme } from './setting-options';

describe('setting options', () => {
  it('reads the ids it offers and ignores others', () => {
    expect(parseTheme('dark')).toBe('dark');
    expect(parseTheme('blue')).toBeUndefined();
    expect(parseLiftUnit('lb')).toBe('lb');
    expect(parseLiftUnit('st')).toBeUndefined();
    expect(parseDistanceUnit('mi')).toBe('mi');
    expect(parseDistanceUnit('lb')).toBeUndefined();
  });
});
