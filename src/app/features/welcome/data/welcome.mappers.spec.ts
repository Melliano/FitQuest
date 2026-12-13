import { parseWeightUnit, toWelcomeWeights } from './welcome.mappers';

describe('welcome mappers', () => {
  it('reads both weights back in kg', () => {
    expect(toWelcomeWeights({ current: 92.4, goal: 85 }, 'kg')).toEqual({
      currentKg: 92.4,
      goalKg: 85,
    });
    expect(toWelcomeWeights({ current: 200, goal: 180 }, 'lb')).toEqual({
      currentKg: 90.7,
      goalKg: 81.6,
    });
  });

  it('waits until both weights are typed in', () => {
    expect(toWelcomeWeights({ current: 92.4, goal: null }, 'kg')).toBeUndefined();
    expect(toWelcomeWeights({ current: 0, goal: 85 }, 'kg')).toBeUndefined();
  });

  it('knows the body weight units', () => {
    expect(parseWeightUnit('st')).toBe('st');
    expect(parseWeightUnit('stone')).toBeUndefined();
  });
});
