import { buildQuotes, PRODUCTS } from './catalog';
import { createStore } from './store';
import type { LiveResponse, Product, Quote } from './types';

/** Prices older than this are no longer called live. The site sends a new message every 2 seconds. */
export const LIVE_FOR_MS = 15_000;

export type QuotesState = {
  /** Prices by product code. A quote object is replaced only when its price or name changes. */
  byCode: Record<string, Quote>;
  /** Codes in display order; the same array while the product list does not change. */
  codes: string[];
  /** Time of the prices on screen (from the site). */
  pricedAt: number;
  live: boolean;
  /** Nothing to show yet and the first request failed. */
  failed: boolean;
};

const empty: QuotesState = { byCode: {}, codes: [], pricedAt: 0, live: false, failed: false };
export const quotesStore = createStore<QuotesState>(empty);

let last: LiveResponse | null = null;
let products: Product[] = PRODUCTS;

/** The site sends UTC without a zone mark. */
export function parseTime(value: string | undefined): number {
  if (!value) return 0;
  const t = Date.parse(/Z|[+-]\d\d:\d\d$/.test(value) ? value : value + 'Z');
  return Number.isFinite(t) ? t : 0;
}

const same = (a: Quote | undefined, b: Quote) =>
  !!a && a.bid === b.bid && a.ask === b.ask && a.name === b.name && a.sub === b.sub && a.icon === b.icon && a.group === b.group && a.decimals === b.decimals;

/** Shows a new answer. Returns false when it held no usable price, so the caller can treat it as a failure. */
export function applyLive(live: LiveResponse | null | undefined, fresh = true): boolean {
  if (!live) return false;
  const list = buildQuotes(live, products);
  if (!list.length) return false;
  last = live;
  const prev = quotesStore.get();
  const byCode: Record<string, Quote> = {};
  for (const q of list) {
    const old = prev.byCode[q.code];
    byCode[q.code] = same(old, q) ? old! : q;
  }
  const codes = list.map(q => q.code);
  const unchanged = codes.length === prev.codes.length && codes.every((c, i) => c === prev.codes[i]);
  quotesStore.set({
    byCode,
    codes: unchanged ? prev.codes : codes,
    pricedAt: parseTime(live.timestamp) || prev.pricedAt,
    live: fresh && !live.isStale,
    failed: false,
  });
  return true;
}

export function setProducts(next: Product[]) {
  products = next;
  if (last) applyLive(last, quotesStore.get().live);
}

export const lastResponse = () => last;

export function markOffline() {
  const s = quotesStore.get();
  if (s.live) quotesStore.set({ live: false });
}

export function markFailed() {
  markOffline();
  if (!quotesStore.get().codes.length) quotesStore.set({ failed: true });
}

export function resetQuotes() {
  last = null;
  products = PRODUCTS;
  quotesStore.set(empty);
}
