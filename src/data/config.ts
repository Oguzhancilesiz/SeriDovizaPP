import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import { NO_ADS, readAds, type AdSettings } from '@/ads/rules';

import { getJson } from './api';
import { GROUPS, PRODUCTS } from './catalog';
import { setProducts } from './quotes';
import { createStore } from './store';
import type { Contact, Product, RemoteConfig } from './types';

const CACHE = 'seri.config';

/** Used until the site answers, and for anything it leaves out. */
const CONTACT: Contact = {
  phone: '0536 283 05 21',
  phoneLink: 'tel:+905362830521',
  address: '19 Mayıs Mahallesi Halaskargazi Caddesi No:212/B, Şişli / İstanbul',
  mapLink: 'https://www.google.com/maps/search/?api=1&query=19+May%C4%B1s+Mahallesi+Halaskargazi+Caddesi+No:212%2FB+%C5%9Ei%C5%9Fli+%C4%B0stanbul',
  hours: [],
};

export type ConfigState = { contact: Contact; pinned: string[]; minVersion: string; notice: string; noticeEn: string; appStoreUrl: string; ads: AdSettings };
export const configStore = createStore<ConfigState>({ contact: CONTACT, pinned: ['USDTRY', 'EURTRY', 'GRAM ALTIN'], minVersion: '', notice: '', noticeEn: '', appStoreUrl: '', ads: NO_ADS });

const isProduct = (p: Product) => !!p?.code && !!p.name && GROUPS.includes(p.group) && Number.isInteger(p.decimals) && p.decimals >= 0 && p.decimals <= 6;

/** Fills gaps with the bundled values, so a wrong or partial answer never empties a screen. */
export function mergeConfig(r: RemoteConfig): { products: Product[]; state: ConfigState } {
  const base = configStore.get();
  const c = r.contact ?? {};
  const https = (u?: string) => (u && /^https:\/\//i.test(u) ? u : undefined);
  const products = Array.isArray(r.products) ? r.products.filter(isProduct).map(p => ({ ...p, sub: p.sub ?? '', icon: p.icon || 'bar' })) : [];
  return {
    products: products.length ? products : PRODUCTS,
    state: {
      contact: {
        phone: c.phone?.trim() || CONTACT.phone,
        phoneLink: c.phoneLink && /^tel:\+?\d{7,15}$/.test(c.phoneLink) ? c.phoneLink : CONTACT.phoneLink,
        address: c.address?.trim() || CONTACT.address,
        mapLink: https(c.mapLink) ?? CONTACT.mapLink,
        hours: Array.isArray(c.hours) ? c.hours.filter(h => h?.label && h.value) : [],
      },
      pinned: Array.isArray(r.pinned) && r.pinned.length ? r.pinned : base.pinned,
      minVersion: r.minVersion ?? '',
      notice: r.notice?.trim() ?? '',
      noticeEn: r.noticeEn?.trim() ?? '',
      appStoreUrl: https(r.appStoreUrl) ?? '',
      ads: readAds(r.ads, Platform.OS),
    },
  };
}

function show(r: RemoteConfig) {
  const { products, state } = mergeConfig(r);
  setProducts(products);
  configStore.set(state);
}

export async function loadConfig() {
  let fresh = false;
  const cached = AsyncStorage.getItem(CACHE)
    .then(raw => {
      if (raw && !fresh) show(JSON.parse(raw) as RemoteConfig);
    })
    .catch(() => {});
  try {
    const r = await getJson<RemoteConfig>('/api/app/config');
    fresh = true;
    show(r);
    await AsyncStorage.setItem(CACHE, JSON.stringify(r));
  } catch {
    await cached;
  }
}
