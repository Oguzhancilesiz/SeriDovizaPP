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
