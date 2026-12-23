import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Tracking from 'expo-tracking-transparency';
import { AppState, Platform, TurboModuleRegistry } from 'react-native';

import { configStore } from '@/data/config';
import { dayKey } from '@/lib/format';

import { countShown, mayInterrupt, type Shown } from './rules';

type Ads = typeof import('react-native-google-mobile-ads');

/** The native module is missing on web and in Expo Go; there every function here means "no ads". */
let mod: Ads | null | undefined;
export function loadAds(): Ads | null {
  if (mod !== undefined) return mod;
  if (Platform.OS === 'web' || !TurboModuleRegistry.get('RNGoogleMobileAdsModule')) return (mod = null);
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = require('react-native-google-mobile-ads') as Ads;
  } catch {
    mod = null;
  }
  return mod;
}

let personal = false;
let started: Promise<boolean> | null = null;
/**
 * Starts AdMob once, after the choices: Google's consent form where the law asks for it, then Apple's tracking question.
 * Ads are personal only when the user allowed tracking; Android has no such question, so its ads are never personal.
 */
export function startAds(): Promise<boolean> {
  const ads = loadAds();
  if (!ads) return Promise.resolve(false);
  started ??= (async () => {
    try {
      await ads.AdsConsent.gatherConsent();
    } catch {
      // Offline or no form for this region.
    }
    if (Platform.OS === 'ios') personal = (await Tracking.requestTrackingPermissionsAsync()).granted;
    if (!(await ads.AdsConsent.getConsentInfo()).canRequestAds) return false;
    await ads.default().setRequestConfiguration({ maxAdContentRating: ads.MaxAdContentRating.PG });
    await ads.default().initialize();
    return true;
  })().catch(() => {
    started = null;
    return false;
  });
  return started;
}
export const request = () => ({ requestNonPersonalizedAdsOnly: !personal });

/** Google's own test ads in development, so taps while testing never break AdMob's rules. */
export const unitFor = (kind: 'banner' | 'interstitial', real: string) => {
  const ads = loadAds();
  return __DEV__ && ads ? (kind === 'banner' ? ads.TestIds.ADAPTIVE_BANNER : ads.TestIds.INTERSTITIAL) : real;
};

export async function privacyFormNeeded(): Promise<boolean> {
  const ads = loadAds();
  if (!ads || !(await startAds())) return false;
  const info = await ads.AdsConsent.getConsentInfo().catch(() => null);
  return info?.privacyOptionsRequirementStatus === ads.AdsConsentPrivacyOptionsRequirementStatus.REQUIRED;
}
export const showPrivacyForm = () => loadAds()?.AdsConsent.showPrivacyOptionsForm().catch(() => {});

const KEY = 'seri.ads';
const AWAY_MS = 30 * 60_000;
let openedAt = Date.now();
let leftAt = 0;
let showing = false;
AppState.addEventListener('change', s => {
  if (s === 'background') leftAt = Date.now();
  else if (s === 'active' && leftAt && Date.now() - leftAt > AWAY_MS) openedAt = Date.now();
});

type Loaded = { show: () => Promise<void>; at: number };
let next: Loaded | null = null;
let loading = false;
let closed: (() => void) | null = null;

function prepare(unit: string) {
  const ads = loadAds();
  // AdMob drops a loaded ad after an hour.
  if (!ads || loading || (next && Date.now() - next.at < 55 * 60_000)) return;
  loading = true;
  const ad = ads.InterstitialAd.createForAdRequest(unitFor('interstitial', unit), request());
  ad.addAdEventListener(ads.AdEventType.LOADED, () => {
    loading = false;
    next = { show: () => ad.show(), at: Date.now() };
  });
  ad.addAdEventListener(ads.AdEventType.CLOSED, () => closed?.());
  ad.addAdEventListener(ads.AdEventType.ERROR, () => {
    loading = false;
    closed?.();
  });
  ad.load();
}

/**
 * A natural pause (a product page was closed). Shows a full-screen ad only when the rules allow it and one is already
 * loaded, so the user never waits for an ad.
 */
export async function adBreak() {
  const ads = configStore.get().ads;
  if (showing || !ads.interstitial || !loadAds()) return;
  const raw = await AsyncStorage.getItem(KEY).catch(() => null);
  const shown = raw ? (JSON.parse(raw) as Shown) : { day: '', count: 0, at: 0 };
  const now = Date.now();
  const today = dayKey(now);
  if (!mayInterrupt(ads, shown, openedAt, now, today) || !(await startAds())) return;
  if (!next || now - next.at > 55 * 60_000) {
    next = null;
    return prepare(ads.interstitial);
  }
  const ad = next;
  next = null;
  showing = true;
  // The product page finishes closing first; iOS refuses to present over a sheet that is on its way out.
  await new Promise(done => setTimeout(done, 600));
  try {
    const end = new Promise<void>(done => (closed = done));
    await ad.show();
    await AsyncStorage.setItem(KEY, JSON.stringify(countShown(shown, now, today))).catch(() => {});
    await end;
  } catch {
    // Not shown: the next pause tries again.
  } finally {
    closed = null;
    showing = false;
  }
}
