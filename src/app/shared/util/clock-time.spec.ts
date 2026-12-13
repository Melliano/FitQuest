import { clockTime, parseClockTime } from './clock-time';

describe('clock time', () => {
  it('reads 24-hour hh:mm times', () => {
    expect(parseClockTime('21:30')).toBe('21:30');
    expect(parseClockTime('00:00')).toBe('00:00');
    expect(parseClockTime('08:05')).toBe('08:05');
  });

  it.each(['24:00', '9:30', '12:60', '21:30:00', ''])('rejects "%s"', (value) => {
    expect(parseClockTime(value)).toBeUndefined();
  });

  it('throws on a bad constant', () => {
    expect(clockTime('07:00')).toBe('07:00');
    expect(() => clockTime('7am')).toThrow('Not a time of day: 7am');
  });
});
