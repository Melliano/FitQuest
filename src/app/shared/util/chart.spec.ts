import { CHART_HEIGHT, CHART_WIDTH, toLineChart } from './chart';

describe('toLineChart', () => {
  const format = (v: number): string => `${Math.round(v)}`;

  it('needs two values to draw a line', () => {
    expect(toLineChart([{ label: '7 Dec', value: 90 }], format, 'Trend')).toBeUndefined();
  });

  it('spreads the values across the chart, highest at the top', () => {
    const chart = toLineChart(
      [
        { label: '19 Oct', value: 85 },
        { label: '30 Nov', value: 90 },
        { label: '7 Dec', value: 95 },
      ],
      format,
      'Estimated 1-rep max by session',
    );

    expect(chart?.xLabels).toEqual(['19 Oct', '7 Dec']);
    expect(chart?.yLabels).toEqual(['97', '90', '84']);
    const [first, , last] = chart?.dots ?? [];
    expect(first?.x).toBeLessThan(last?.x ?? 0);
    expect(last?.x).toBeLessThanOrEqual(CHART_WIDTH);
    expect(last?.y).toBeLessThan(first?.y ?? 0);
    expect(first?.y).toBeLessThanOrEqual(CHART_HEIGHT);
    expect(last?.isLast).toBe(true);
  });

  it('draws a flat line through the middle when nothing changed', () => {
    const chart = toLineChart(
      [
        { label: 'a', value: 80 },
        { label: 'b', value: 80 },
      ],
      format,
      'Trend',
    );

    expect(chart?.dots.map((d) => d.y)).toEqual([CHART_HEIGHT / 2, CHART_HEIGHT / 2]);
  });
});
