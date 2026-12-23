/** Which ads to show and how often. Everything comes from the site's admin panel. */
export type AdSettings = { banner: string; interstitial: string; everyMinutes: number; perDay: number };
export const NO_ADS: AdSettings = { banner: '', interstitial: '', everyMinutes: 5, perDay: 0 };

export type RemoteAds = { enabled?: boolean; bannerIos?: string; bannerAndroid?: string; interstitialIos?: string; interstitialAndroid?: string; everyMinutes?: number; perDay?: number };

const unit = (u: string | undefined) => (u && /^ca-app-pub-\d{16}\/\d{6,}$/.test(u) ? u : '');
const between = (n: unknown, lo: number, hi: number, other: number) => (typeof n === 'number' && Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.floor(n))) : other);

export function readAds(r: RemoteAds | undefined, os: string): AdSettings {
  if (!r?.enabled) return NO_ADS;
  const ios = os === 'ios';
  return {
    banner: unit(ios ? r.bannerIos : r.bannerAndroid),
    interstitial: unit(ios ? r.interstitialIos : r.interstitialAndroid),
    everyMinutes: between(r.everyMinutes, 2, 120, 5),
    perDay: between(r.perDay, 0, 10, 0),
  };
}

/** Full-screen ads shown so far: day key, count that day, time of the last one. */
export type Shown = { day: string; count: number; at: number };
/** Nobody opens the app to see an ad: the first minutes are always free of full-screen ads. */
export const GRACE_MS = 2 * 60_000;

export function mayInterrupt(ads: AdSettings, shown: Shown, openedAt: number, now: number, today: string): boolean {
  if (!ads.interstitial || now - openedAt < GRACE_MS || now - shown.at < ads.everyMinutes * 60_000) return false;
  return (shown.day === today ? shown.count : 0) < ads.perDay;
}
export const countShown = (shown: Shown, now: number, today: string): Shown => ({ day: today, count: (shown.day === today ? shown.count : 0) + 1, at: now });
