import {
  bodyWeightFromInput,
  bodyWeightInputUnit,
  bodyWeightToInput,
  distanceFromUnit,
  distanceToUnit,
  formatBodyWeight,
  formatDistance,
  formatDistanceProgress,
  formatDistanceTarget,
  formatLift,
  formatLiftNumber,
  formatWeightChange,
  formatWeightProgress,
  formatWeightTarget,
  liftFromUnit,
  liftToUnit,
} from './units';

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

  it('types and shows body weight in kg, or pounds for stones', () => {
    expect(bodyWeightInputUnit('st')).toBe('lb');
    expect(bodyWeightToInput(84.6, 'st')).toBe(186.5);
    expect(bodyWeightFromInput(186.5, 'lb')).toBe(84.6);
    expect(bodyWeightFromInput(84.64, 'kg')).toBe(84.6);
    expect(formatWeightChange(0.4, 'st')).toBe('0.9 lb');
  });

  it('types distances in km or miles and saves them in km', () => {
    expect(distanceToUnit(5.2, 'mi')).toBe(3.2);
    expect(distanceFromUnit(3.1, 'mi')).toBe(4.99);
    expect(distanceFromUnit(5.234, 'km')).toBe(5.23);
  });

  it('shows goal targets and progress without a trailing .0', () => {
    expect(formatDistanceTarget(15, 'km')).toBe('15 km');
    expect(formatDistanceProgress(4.2, 15, 'mi')).toBe('2.6 of 9.3 mi');
    expect(formatWeightTarget(2, 'kg')).toBe('2 kg');
    expect(formatWeightProgress(1.2, 2, 'st')).toBe('2.6 of 4.4 lb');
  });

  it('shows a lift weight without its unit', () => {
    expect(formatLiftNumber(91.84, 'kg')).toBe('91.8');
    expect(formatLiftNumber(91.8, 'lb')).toBe('202');
  });
});
