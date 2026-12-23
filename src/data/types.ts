/** GET /api/quotes/live and the "quotesUpdated" message of /rateHub (same body). */
import type { RemoteAds } from '@/ads/rules';

export type LiveResponse = {
  success?: boolean;
  timestamp?: string;
  /** The site could not reach its own price source; prices are the last known ones. */
  isStale?: boolean;
  categories?: { id: string; name?: string; instruments?: { symbol: string; name?: string; bid: number; ask: number }[] }[];
};

export type GroupKey = 'doviz' | 'altin' | 'sarrafiye' | 'uluslararasi';

/** icon: "us" flag, "eu us" pair of flags, "bar" / "bar s" ingot (gold / silver), "coin 26" coin of that diameter. */
export type Product = { code: string; group: GroupKey; name: string; sub: string; decimals: number; icon: string };

/** A product with its current price. `symbol` is the code as the site sent it (needed by the history endpoint). */
export type Quote = Product & { symbol: string; bid: number; ask: number };

export type Contact = { phone: string; phoneLink: string; address: string; mapLink: string; hours: { label: string; value: string }[] };

/** GET /api/app/config. Every field is optional: what is missing comes from the copy bundled in the app. */
export type RemoteConfig = {
  products?: Product[];
  pinned?: string[];
  contact?: Partial<Contact>;
  minVersion?: string;
  notice?: string;
  noticeEn?: string;
  appStoreUrl?: string;
  ads?: RemoteAds;
};
