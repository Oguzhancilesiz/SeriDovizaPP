export type XY = [x: number, y: number];

/** Averages neighbours so a long series keeps its shape with at most `max` points. The last point is kept as it is. */
export function thin<T extends { at: number; ask: number }>(points: T[], max: number): { at: number; ask: number }[] {
  if (points.length <= max) return points;
  const size = (points.length - 1) / (max - 1);
  const out: { at: number; ask: number }[] = [];
  for (let i = 0; i < max - 1; i++) {
    const part = points.slice(Math.floor(i * size), Math.max(Math.floor(i * size) + 1, Math.floor((i + 1) * size)));
    out.push({ at: part.reduce((s, p) => s + p.at, 0) / part.length, ask: part.reduce((s, p) => s + p.ask, 0) / part.length });
  }
  out.push(points[points.length - 1]!);
  return out;
}

/** Screen positions of a series inside width x height, with `pad` left free above and below. A flat line sits in the middle. */
export function place(points: { at: number; ask: number }[], width: number, height: number, pad: number): XY[] {
  if (!points.length) return [];
  const v = points.map(p => p.ask);
  const lo = Math.min(...v), hi = Math.max(...v);
  const t0 = points[0]!.at, span = points[points.length - 1]!.at - t0 || 1;
  return points.map(p => [((p.at - t0) / span) * width, hi === lo ? height / 2 : pad + ((hi - p.ask) / (hi - lo)) * (height - 2 * pad)]);
}

/** Smooth line through every point that never rises above or falls below the real prices (monotone cubic). */
export function linePath(p: XY[]): string {
  if (!p.length) return '';
  const f = (n: number) => +n.toFixed(1);
  const n = p.length;
  const slope = p.slice(1).map((b, i) => (b[1] - p[i]![1]) / (b[0] - p[i]![0] || 1));
  const m = p.map((_, i) => {
    const a = slope[i - 1], b = slope[i];
    if (a === undefined || b === undefined) return a ?? b ?? 0;
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  let d = `M${f(p[0]![0])} ${f(p[0]![1])}`;
  for (let i = 1; i < n; i++) {
    const [x0, y0] = p[i - 1]!, [x1, y1] = p[i]!;
    const h = (x1 - x0) / 3;
    d += `C${f(x0 + h)} ${f(y0 + m[i - 1]! * h)} ${f(x1 - h)} ${f(y1 - m[i]! * h)} ${f(x1)} ${f(y1)}`;
  }
  return d;
}
