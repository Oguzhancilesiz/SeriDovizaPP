import { useEffect } from 'react';

import { getJson } from './api';
import { parseTime } from './quotes';
import { createStore, useStore } from './store';

export type Range = 'week' | 'month' | 'year';
export type Point = { at: number; ask: number };
type Answer = { success: boolean; points?: { time: string; bid: number; ask: number }[] };
export type History = Point[] | 'failed';

/** The site records a price every hour; with only a few of them the chart would be a meaningless flat line. */
export const ENOUGH = 6;
const FRESH_MS = 5 * 60_000;
const AT_ONCE = 3;

const store = createStore<{ byKey: Record<string, History> }>({ byKey: {} });
const askedAt = new Map<string, number>();
const waiting: (() => Promise<void>)[] = [];
let running = 0;

function next() {
  while (running < AT_ONCE && waiting.length) {
    running++;
    waiting.shift()!().finally(() => {
      running--;
      next();
    });
  }
}

async function load(symbol: string, range: Range, key: string) {
  let result: History = 'failed';
  try {
    const r = await getJson<Answer>(`/api/quotes/history?symbol=${encodeURIComponent(symbol)}&range=${range}`);
    if (r.success) result = (r.points ?? []).map(p => ({ at: parseTime(p.time), ask: p.ask })).filter(p => p.at > 0 && p.ask > 0);
  } catch {
    // Stays 'failed'.
  }
  // A failure is asked again next time, and never replaces a chart that is already known.
  if (result === 'failed') {
    askedAt.delete(key);
    if (Array.isArray(store.get().byKey[key])) return;
  }
  store.set({ byKey: { ...store.get().byKey, [key]: result } });
}

/** undefined while loading. A chart seen before shows at once and is refreshed behind it. `first` jumps the queue. */
export function useHistory(symbol: string | undefined, range: Range, first = false): History | undefined {
  const key = `${symbol}|${range}`;
  useEffect(() => {
    if (!symbol || Date.now() - (askedAt.get(key) ?? 0) < FRESH_MS) return;
    askedAt.set(key, Date.now());
    const job = () => load(symbol, range, key);
    if (first) waiting.unshift(job);
    else waiting.push(job);
    next();
  }, [symbol, range, key, first]);
  return useStore(store, s => s.byKey[key]);
}

/** Recorded prices with the price on screen as the last point. */
export function withNow(points: Point[], ask: number, at: number): Point[] {
  const last = points[points.length - 1];
  return last && at > last.at ? [...points, { at, ask }] : points;
}
