import { formatBodyWeight, formatDistance, formatLift, liftFromUnit, liftToUnit } from './units';

describe('units', () => {
  it.each([
    { kg: 72.5, unit: 'kg', text: '72.5 kg' },
    { kg: 80, unit: 'kg', text: '80 kg' },
    { kg: 72.5, unit: 'lb', text: '160 lb' },
  ] as const)('shows $kg kg of lifting as $text', ({ kg, unit, text }) => {
    expect(formatLift(kg, unit)).toBe(text);
  });

  it('turns typed pounds back into kg', () => {
    expect(liftFromUnit(160, 'lb')).toBe(72.57);
    expect(liftFromUnit(72.5, 'kg')).toBe(72.5);
    expect(liftToUnit(72.5, 'lb')).toBe(160);
  });

  it.each([
    { unit: 'kg', text: '84.6 kg' },
    { unit: 'lb', text: '186.5 lb' },
    { unit: 'st', text: '13 st 4.5 lb' },
  ] as const)('shows body weight in $unit', ({ unit, text }) => {
    expect(formatBodyWeight(84.6, unit)).toBe(text);
  });

  it('shows distance in km or miles', () => {
    expect(formatDistance(5.2, 'km')).toBe('5.2 km');
    expect(formatDistance(5.2, 'mi')).toBe('3.2 mi');
  });
});
