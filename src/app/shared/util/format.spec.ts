import { formatDuration, formatNumber, formatPoints, parseDuration, toPercent } from './format';

describe('format', () => {
  it('groups thousands', () => {
    expect(formatNumber(12000)).toBe('12,000');
  });

  it.each([
    { value: 52, text: '+52' },
    { value: -1500, text: '−1,500' },
    { value: 0, text: '0' },
  ])('writes $value points as $text', ({ value, text }) => {
    expect(formatPoints(value)).toBe(text);
  });

  it.each([
    { seconds: 1900, text: '31:40' },
    { seconds: 3725, text: '1:02:05' },
    { seconds: 59, text: '0:59' },
  ])('writes $seconds seconds as $text', ({ seconds, text }) => {
    expect(formatDuration(seconds)).toBe(text);
  });

  it.each([
    { text: '31:40', seconds: 1900 },
    { text: '1:02:05', seconds: 3725 },
    { text: '32', seconds: 1920 },
    { text: ' 5:00 ', seconds: 300 },
  ])('reads $text as $seconds seconds', ({ text, seconds }) => {
    expect(parseDuration(text)).toBe(seconds);
  });

  it.each(['', '31:75', 'abc', '1:2:3:4', '-5'])('rejects "%s" as a time', (text) => {
    expect(parseDuration(text)).toBeUndefined();
  });

  it('clamps percentages to 0–100', () => {
    expect(toPercent(3, 2)).toBe(100);
    expect(toPercent(1, 3)).toBe(33);
    expect(toPercent(0, 0)).toBe(0);
  });
});
