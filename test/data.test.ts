import { beforeEach, describe, expect, it } from 'vitest';

import { convert } from '@/data/calc';
import { buildQuotes, normalizeCode } from '@/data/catalog';
import { mergeConfig } from '@/data/config';
import { loadPrefs, MAX_PINNED, prefsStore, setTheme, togglePin } from '@/data/prefs';
import { applyLive, markFailed, markOffline, parseTime, quotesStore, resetQuotes, setProducts } from '@/data/quotes';
import type { LiveResponse } from '@/data/types';

const live = (usd = 51.478, extra: Partial<LiveResponse> = {}): LiveResponse => ({
  timestamp: '2026-12-23T17:38:00',
  isStale: false,
  categories: [
    { id: 'Parity', instruments: [{ symbol: 'EUR/USD', bid: 1.0651, ask: 1.0668 }] },
    { id: 'Currency', instruments: [{ symbol: 'EUR/TRY', bid: 54.84, ask: 54.991 }, { symbol: 'USDTRY', bid: usd, ask: 51.547 }, { symbol: 'XXXTRY', name: 'Yeni birim', bid: 3, ask: 4 }] },
    { id: 'Sarrafiye', instruments: [{ symbol: 'YENI GREMESE', bid: 97394, ask: 99190 }, { symbol: 'ESKI TAM', bid: 0, ask: 5 }] },
  ],
  ...extra,
});

beforeEach(resetQuotes);

describe('catalog', () => {
  it('normalizes the codes the site sends', () => {
    expect(['USD/TRY', 'usd/tl', 'YENI GREMESE', ' ONS '].map(normalizeCode)).toEqual(['USDTRY', 'USDTRY', 'YENI GREMSE', 'ONS']);
  });
  it('orders by catalog, keeps unknown products last and drops empty prices', () => {
    const q = buildQuotes(live());
    expect(q.map(x => x.code)).toEqual(['USDTRY', 'EURTRY', 'YENI GREMSE', 'EURUSD', 'XXXTRY']);
    expect(q.at(-1)).toMatchObject({ group: 'doviz', name: 'Yeni birim', decimals: 4 });
    expect(q[2]!.symbol).toBe('YENI GREMESE');
  });
});

describe('quotes', () => {
  it('reads site times as UTC', () => {
    expect(parseTime('2026-12-23T17:38:00')).toBe(Date.UTC(2026, 11, 23, 17, 38));
    expect(parseTime('2026-12-23T20:38:00+03:00')).toBe(Date.UTC(2026, 11, 23, 17, 38));
    expect(parseTime('x')).toBe(0);
  });
  it('replaces only what changed', () => {
    applyLive(live());
    const a = quotesStore.get();
    applyLive(live(51.6));
    const b = quotesStore.get();
    expect(b.codes).toBe(a.codes);
    expect(b.byCode.EURTRY).toBe(a.byCode.EURTRY);
    expect(b.byCode.USDTRY).not.toBe(a.byCode.USDTRY);
  });
  it('is not live when the site says its prices are old, or for saved prices', () => {
    applyLive(live(51, { isStale: true }));
    expect(quotesStore.get().live).toBe(false);
    applyLive(live(), false);
    expect(quotesStore.get().live).toBe(false);
  });
  it('keeps prices on screen when the connection drops', () => {
    applyLive(live());
    markFailed();
    expect(quotesStore.get()).toMatchObject({ live: false, failed: false });
    expect(quotesStore.get().codes.length).toBe(5);
  });
  it('reports a failure only when there is nothing to show, and ignores empty answers', () => {
    expect(applyLive({ categories: [] })).toBe(false);
    markOffline();
    expect(quotesStore.get().failed).toBe(false);
    markFailed();
    expect(quotesStore.get().failed).toBe(true);
    applyLive(live());
    expect(quotesStore.get()).toMatchObject({ failed: false, live: true });
  });
  it('applies new names from the site at once', () => {
    applyLive(live());
    setProducts([{ code: 'USDTRY', group: 'doviz', name: 'ABD doları', sub: '', decimals: 3, icon: 'us' }]);
    expect(quotesStore.get().byCode.USDTRY).toMatchObject({ name: 'ABD doları', decimals: 3 });
    expect(quotesStore.get().live).toBe(true);
  });
});

describe('calculator', () => {
  it('uses the buying price when the customer sells and the selling price when they buy', () => {
    const [usd, eur] = buildQuotes(live());
    expect(convert(1500, 'sell', usd!, null)).toBeCloseTo(77217);
    expect(convert(100, 'buy', usd!, null)).toBeCloseTo(5154.7);
    expect(convert(100, 'sell', usd!, eur!)).toBeCloseTo((100 * 51.478) / 54.991);
    expect(convert(100, 'buy', usd!, eur!)).toBeCloseTo((100 * 51.547) / 54.84);
  });
});

describe('config', () => {
  it('falls back for anything missing or unsafe', () => {
    const { products, state } = mergeConfig({ products: [{ code: '', group: 'doviz', name: 'x', sub: '', decimals: 2, icon: '' }], contact: { phone: ' ', phoneLink: 'javascript:1', mapLink: 'http://x' }, appStoreUrl: 'itms://x' });
    expect(products.length).toBeGreaterThan(30);
    expect(state.contact.phone).toBe('0536 283 05 21');
    expect(state.contact.phoneLink).toMatch(/^tel:/);
    expect(state.contact.mapLink).toMatch(/^https:/);
    expect(state).toMatchObject({ minVersion: '', notice: '', appStoreUrl: '' });
  });
  it('takes what the site sends', () => {
    const { state } = mergeConfig({ pinned: ['ONS'], minVersion: '1.2.0', notice: ' Bugün 18:00 ', contact: { hours: [{ label: 'Hafta içi', value: '09:00 - 19:00' }] } });
    expect(state).toMatchObject({ pinned: ['ONS'], minVersion: '1.2.0', notice: 'Bugün 18:00' });
    expect(state.contact.hours).toHaveLength(1);
  });
});

describe('prefs', () => {
  it('starts from the shop board, limits the count and is kept', async () => {
    await loadPrefs();
    expect(togglePin('ONS')).toBe('pinned');
    expect(prefsStore.get().pinned).toEqual(['USDTRY', 'EURTRY', 'GRAM ALTIN', 'ONS']);
    togglePin('GBPTRY');
    expect(prefsStore.get().pinned).toHaveLength(MAX_PINNED);
    expect(togglePin('CHFTRY')).toBe('full');
    expect(togglePin('ONS')).toBe('unpinned');
    setTheme('dark');
    prefsStore.set({ theme: 'system', pinned: null });
    await loadPrefs();
    expect(prefsStore.get()).toMatchObject({ theme: 'dark', pinned: ['USDTRY', 'EURTRY', 'GRAM ALTIN', 'GBPTRY'] });
  });
});
