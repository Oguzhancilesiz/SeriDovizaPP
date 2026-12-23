import type { GroupKey, LiveResponse, Product, Quote } from './types';

export const GROUPS: GroupKey[] = ['doviz', 'altin', 'sarrafiye', 'uluslararasi'];

/** Bundled copy of the site's QuoteCatalog.cs. /api/app/config replaces it, so names can change without an app update. */
const rows: [code: string, group: GroupKey, name: string, sub: string, decimals: number, icon: string][] = [
  ['USDTRY', 'doviz', 'Dolar', 'Amerikan doları', 2, 'us'],
  ['EURTRY', 'doviz', 'Euro', 'Avrupa Birliği', 2, 'eu'],
  ['GBPTRY', 'doviz', 'Sterlin', 'İngiliz sterlini', 2, 'gb'],
  ['CHFTRY', 'doviz', 'Frank', 'İsviçre frangı', 2, 'ch'],
  ['CADTRY', 'doviz', 'Kanada doları', 'CAD', 2, 'ca'],
  ['AUDTRY', 'doviz', 'Avustralya doları', 'AUD', 2, 'au'],
  ['SARTRY', 'doviz', 'Riyal', 'Suudi Arabistan riyali', 2, 'sa'],
  ['JPYTRY', 'doviz', 'Yen', 'Japon yeni', 4, 'jp'],
  ['GRAM ALTIN', 'altin', 'Gram altın', '24 ayar', 2, 'bar'],
  ['HAS ALTIN', 'altin', 'Has altın', 'Gram', 2, 'bar'],
  ['22 AYAR', 'altin', '22 ayar', 'Gram', 2, 'bar'],
  ['14 AYAR', 'altin', '14 ayar', 'Gram', 2, 'bar'],
  ['GUMUSTRY', 'altin', 'Gümüş', 'Gram', 2, 'bar s'],
  ['YENI CEYREK', 'sarrafiye', 'Yeni çeyrek', '', 0, 'coin 18'],
  ['ESKI CEYREK', 'sarrafiye', 'Eski çeyrek', '', 0, 'coin 18'],
  ['YENI YARIM', 'sarrafiye', 'Yeni yarım', '', 0, 'coin 22'],
  ['ESKI YARIM', 'sarrafiye', 'Eski yarım', '', 0, 'coin 22'],
  ['YENI TAM', 'sarrafiye', 'Yeni tam', '', 0, 'coin 26'],
  ['ESKI TAM', 'sarrafiye', 'Eski tam', '', 0, 'coin 26'],
  ['YENI ATA', 'sarrafiye', 'Yeni Ata', '', 0, 'coin 26'],
  ['ESKI ATA', 'sarrafiye', 'Eski Ata', '', 0, 'coin 26'],
  ['YENI GREMSE', 'sarrafiye', 'Yeni gremse', '', 0, 'coin 29'],
  ['ESKI GREMSE', 'sarrafiye', 'Eski gremse', '', 0, 'coin 29'],
  ['YENI ATA 5', 'sarrafiye', 'Yeni beşli Ata', '', 0, 'coin 32'],
  ['ESKI ATA 5', 'sarrafiye', 'Eski beşli Ata', '', 0, 'coin 32'],
  ['ONS', 'uluslararasi', 'Ons altın', 'Dolar', 2, 'bar'],
  ['USDKG', 'uluslararasi', 'Külçe altın, kilo', 'Dolar', 0, 'bar'],
  ['EURKG', 'uluslararasi', 'Külçe altın, kilo', 'Euro', 0, 'bar'],
  ['GUMUS ONS', 'uluslararasi', 'Ons gümüş', 'Dolar', 2, 'bar s'],
  ['GUMUSUSD', 'uluslararasi', 'Gümüş, kilo', 'Dolar', 2, 'bar s'],
  ['GUMUSEUR', 'uluslararasi', 'Gümüş, kilo', 'Euro', 2, 'bar s'],
  ['EURUSD', 'uluslararasi', 'Euro / Dolar', '', 4, 'eu us'],
  ['GBPUSD', 'uluslararasi', 'Sterlin / Dolar', '', 4, 'gb us'],
  ['USDCHF', 'uluslararasi', 'Dolar / Frank', '', 4, 'us ch'],
  ['USDJPY', 'uluslararasi', 'Dolar / Yen', '', 2, 'us jp'],
  ['USDCAD', 'uluslararasi', 'Dolar / Kanada doları', '', 4, 'us ca'],
  ['AUDUSD', 'uluslararasi', 'Avustralya doları / Dolar', '', 4, 'au us'],
  ['USDSAR', 'uluslararasi', 'Dolar / Riyal', '', 4, 'us sa'],
];
export const PRODUCTS: Product[] = rows.map(([code, group, name, sub, decimals, icon]) => ({ code, group, name, sub, decimals, icon }));

/** Gold coins shown as one row with new and old mint prices. */
export const COINS: { key: string; tr: string; en: string; size: number }[] = [
  { key: 'CEYREK', tr: 'Çeyrek', en: 'Quarter', size: 26 },
  { key: 'YARIM', tr: 'Yarım', en: 'Half', size: 30 },
  { key: 'TAM', tr: 'Tam', en: 'Full', size: 35 },
  { key: 'ATA', tr: 'Ata', en: 'Ata', size: 35 },
  { key: 'GREMSE', tr: 'Gremse', en: 'Gremse', size: 40 },
  { key: 'ATA 5', tr: 'Beşli Ata', en: 'Five Ata', size: 44 },
];

/** "USD/TRY", "USD/TL" -> "USDTRY"; "YENI GREMESE" -> "YENI GREMSE". Same rules as QuoteCatalog.Normalize. */
export function normalizeCode(code: string): string {
  let c = code.trim().toUpperCase().replace('GREMESE', 'GREMSE');
  if (c.endsWith('/TL')) c = c.slice(0, -3) + 'TRY';
  return c.length === 7 && c[3] === '/' ? c.slice(0, 3) + c.slice(4) : c;
}

const fallback: Record<string, [GroupKey, string]> = {
  Currency: ['doviz', 'coin 26'],
  Sarrafiye: ['sarrafiye', 'coin 26'],
  Parity: ['uluslararasi', 'coin 26'],
  GramSilver: ['altin', 'bar s'],
};

/** Turns the site's answer into the ordered list the app shows. Unknown codes are kept, at the end of their group. */
export function buildQuotes(live: LiveResponse, products: Product[] = PRODUCTS): Quote[] {
  const known = new Map(products.map((p, i) => [p.code, { p, i }]));
  const seen = new Map<string, { q: Quote; i: number }>();
  for (const category of live.categories ?? [])
    for (const it of category.instruments ?? []) {
      if (!it.symbol?.trim() || !(it.bid > 0) || !(it.ask > 0)) continue;
      const code = normalizeCode(it.symbol);
      if (seen.has(code)) continue;
      const hit = known.get(code);
      const [group, icon] = fallback[category.id] ?? (['altin', 'bar'] as [GroupKey, string]);
      const product = hit?.p ?? { code, group, icon, name: it.name?.trim() || it.symbol, sub: '', decimals: it.bid < 10 ? 4 : 2 };
      seen.set(code, { q: { ...product, symbol: it.symbol, bid: it.bid, ask: it.ask }, i: hit?.i ?? 1000 });
    }
  return [...seen.values()].sort((a, b) => a.i - b.i).map(x => x.q);
}
