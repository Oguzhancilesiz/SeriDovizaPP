import { describe, expect, it } from 'vitest';

import { linePath, place, thin } from '@/lib/chart';

const series = (n: number) => Array.from({ length: n }, (_, i) => ({ at: i * 3600_000, ask: 50 + Math.sin(i) }));

describe('chart', () => {
  it('thins long series and keeps the last price', () => {
    const all = series(168), few = thin(all, 24);
    expect(few).toHaveLength(24);
    expect(few.at(-1)).toEqual(all.at(-1));
    expect(few.every((p, i) => !i || p.at > few[i - 1]!.at)).toBe(true);
    expect(thin(series(10), 24)).toHaveLength(10);
  });
  it('places prices inside the box, higher prices higher up', () => {
    const xy = place([{ at: 0, ask: 10 }, { at: 5, ask: 20 }, { at: 10, ask: 15 }], 100, 50, 5);
    expect(xy).toEqual([[0, 45], [50, 5], [100, 25]]);
    expect(place([{ at: 0, ask: 7 }, { at: 1, ask: 7 }], 100, 50, 5).map(p => p[1])).toEqual([25, 25]);
  });
  it('draws a line that stays between the real prices', () => {
    const xy = place(series(40), 300, 100, 10);
    const ys = [...linePath(xy).matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(m => Number(m[2]));
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(10);
    expect(Math.max(...ys)).toBeLessThanOrEqual(90);
    expect(linePath([])).toBe('');
  });
});
