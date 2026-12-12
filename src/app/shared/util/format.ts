const numberFormat = new Intl.NumberFormat('en-GB');
const oneDecimal = new Intl.NumberFormat('en-GB', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** "1,750". */
export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

/** "84.6". */
export function formatOneDecimal(value: number): string {
  return oneDecimal.format(value);
}

/** "+52", "−1,500" (with a real minus sign), "0". */
export function formatPoints(value: number): string {
  if (value > 0) {
    return `+${formatNumber(value)}`;
  }
  if (value < 0) {
    return `−${formatNumber(-value)}`;
  }
  return '0';
}

/** "31:40" from seconds; hours when needed ("1:02:05"). */
export function formatDuration(totalSeconds: number): string {
  const seconds = Math.round(totalSeconds);
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** Reads "31:40", "1:02:05" or "32" (minutes) as seconds. Undefined when it can't. */
export function parseDuration(text: string): number | undefined {
  const parts = text.trim().split(':');
  if (parts.length === 0 || parts.length > 3 || parts.some((p) => !/^\d+$/.test(p))) {
    return undefined;
  }
  const numbers = parts.map(Number);
  const [a = 0, b = 0, c = 0] = numbers;
  switch (numbers.length) {
    case 1:
      return a * 60;
    case 2:
      return b < 60 ? a * 60 + b : undefined;
    default:
      return b < 60 && c < 60 ? a * 3600 + b * 60 + c : undefined;
  }
}

/** A percentage for a CSS width: "67%", clamped to 0–100. */
export function toPercent(have: number, need: number): number {
  if (need <= 0) {
    return have > 0 ? 100 : 0;
  }
  return Math.max(0, Math.min(100, Math.round((have / need) * 100)));
}
