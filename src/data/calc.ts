import { createStore } from './store';
import type { Quote } from './types';

/** target null = Turkish lira. raw is the typed amount with "." as decimal mark and no grouping. */
export type CalcState = { mode: 'sell' | 'buy'; raw: string; product: string; target: string | null };
export const calcStore = createStore<CalcState>({ mode: 'sell', raw: '100', product: 'USDTRY', target: null });

/** Only products priced in lira can be calculated. */
export const canCalculate = (q: Pick<Quote, 'group'>) => q.group !== 'uluslararasi';

/**
 * Customer sells (mode "sell"): we pay our buying price and hand over the target at our selling price.
 * Customer buys: the product costs our selling price, paid with a target we take at our buying price.
 */
export function convert(amount: number, mode: 'sell' | 'buy', product: Quote, target: Quote | null): number {
  const lira = amount * (mode === 'sell' ? product.bid : product.ask);
  if (!target) return lira;
  return lira / (mode === 'sell' ? target.ask : target.bid);
}

/** One key of the keypad: a digit, "." or "back". `fresh` = the amount was not typed yet, so the first digit replaces it. */
export function pressKey(raw: string, key: string, fresh: boolean): string {
  if (key === 'back') return raw.slice(0, -1);
  if (key === '.') return fresh || !raw ? '0.' : raw.includes('.') ? raw : raw + '.';
  if (fresh || raw === '0') return key;
  const [int = '', dec] = raw.split('.');
  if (dec === undefined ? int.length >= 9 : dec.length >= 2) return raw;
  return raw + key;
}

/** Steps of the amount ruler: money moves by tens, grams and coins one by one. */
export const rulerOf = (group: Quote['group'] | undefined) => (group === 'altin' ? { step: 1, max: 500 } : group === 'sarrafiye' ? { step: 1, max: 100 } : { step: 10, max: 5000 });
