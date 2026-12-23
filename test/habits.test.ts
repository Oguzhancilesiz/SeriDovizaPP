import { describe, expect, it } from 'vitest';

import { countShown, GRACE_MS, mayInterrupt, NO_ADS, readAds } from '@/ads/rules';
import { habitsStore, loadHabits, timeToAskRating } from '@/data/habits';
import { loadPrefs, movePin, pinsNow, restorePins, togglePin } from '@/data/prefs';
import { plain } from '@/lib/format';
import { routeOf } from '@/lib/link';

const DAY = 86_400_000;

describe('ads', () => {
  const unit = 'ca-app-pub-9718271744556819/1234567890';
  const ads = readAds({ enabled: true, bannerIos: unit, interstitialIos: unit, bannerAndroid: 'x', everyMinutes: 5, perDay: 2 }, 'ios');
  const none = { day: '', count: 0, at: 0 };
  it('are off unless the site turns them on with real units', () => {
    expect(readAds(undefined, 'ios')).toEqual(NO_ADS);
    expect(readAds({ enabled: false, bannerIos: unit }, 'ios')).toEqual(NO_ADS);
    expect(readAds({ enabled: true, bannerAndroid: 'x' }, 'android').banner).toBe('');
    expect(readAds({ enabled: true, everyMinutes: 0, perDay: 99 }, 'ios')).toMatchObject({ everyMinutes: 2, perDay: 10 });
  });
  it('interrupt only after the first minutes, spaced out and up to the daily count', () => {
    const now = 1e12;
    expect(mayInterrupt(ads, none, now, now + GRACE_MS - 1, 'a')).toBe(false);
    expect(mayInterrupt(ads, none, now, now + GRACE_MS, 'a')).toBe(true);
    const once = countShown(none, now, 'a');
    expect(mayInterrupt(ads, once, 0, now + 4 * 60_000, 'a')).toBe(false);
    expect(mayInterrupt(ads, once, 0, now + 5 * 60_000, 'a')).toBe(true);
    const twice = countShown(once, now, 'a');
    expect(mayInterrupt(ads, twice, 0, now + DAY, 'a')).toBe(false);
    expect(mayInterrupt(ads, twice, 0, now + DAY, 'b')).toBe(true);
    expect(mayInterrupt(NO_ADS, none, 0, now, 'a')).toBe(false);
  });
});

describe('links', () => {
  it('open the shared product, and leave other addresses alone', () => {
    expect(routeOf('https://seridoviz.com/uygulama?urun=GRAM%20ALTIN')).toBe('/urun/GRAM%20ALTIN');
    expect(routeOf('/uygulama?urun=USDTRY')).toBe('/urun/USDTRY');
    expect(routeOf('https://seridoviz.com/uygulama')).toBe('/');
    expect(routeOf('https://seridoviz.com/uygulama?urun=%E0%A4%A')).toBe('/');
    expect(routeOf('seridoviz://uygulama?urun=EURTRY')).toBe('/urun/EURTRY');
    expect(routeOf('/hesapla')).toBe('/hesapla');
    expect(routeOf('/uygulamalar')).toBe('/uygulamalar');
  });
});

describe('habits', () => {
  it('asks for a rating on the third day, then not again for months', async () => {
    const start = new Date(2026, 11, 1, 12).getTime();
    await loadHabits(start);
    await loadHabits(start + 1000);
    expect(habitsStore.get().days).toBe(1);
    await loadHabits(start + DAY);
    expect(timeToAskRating(start + DAY)).toBe(false);
    await loadHabits(start + 2 * DAY);
    expect(timeToAskRating(start + 2 * DAY)).toBe(true);
    expect(timeToAskRating(start + 30 * DAY)).toBe(false);
    expect(timeToAskRating(start + 130 * DAY)).toBe(true);
  });
  it('orders pins and undoes an unpin', async () => {
    await loadPrefs();
    movePin('GRAM ALTIN', -1);
    expect(pinsNow()).toEqual(['USDTRY', 'GRAM ALTIN', 'EURTRY']);
    movePin('USDTRY', -1);
    const before = pinsNow();
    togglePin('GRAM ALTIN');
    expect(pinsNow()).toEqual(['USDTRY', 'EURTRY']);
    restorePins(before);
    expect(pinsNow()).toEqual(['USDTRY', 'GRAM ALTIN', 'EURTRY']);
  });
  it('searches without Turkish letters or case', () => {
    expect(plain('ÇEYREK')).toBe('ceyrek');
    expect(plain('Altın')).toBe(plain('ALTIN'));
    expect(plain('İsviçre')).toBe('isvicre');
  });
});
