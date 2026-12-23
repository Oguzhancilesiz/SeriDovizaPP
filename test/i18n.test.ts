import { describe, expect, it, vi } from 'vitest';

vi.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'de' }] }));
const { hoursOf, lang, nameOf } = await import('@/lib/i18n');
const { PRODUCTS } = await import('@/data/catalog');

describe('language', () => {
  it('is English on phones that are not Turkish', () => expect(lang).toBe('en'));
  it('has an English name for every product, and keeps the site name for unknown ones', () => {
    for (const p of PRODUCTS) expect(nameOf(p).name).not.toMatch(/[çğıöşüÇĞİÖŞÜ]/);
    expect(nameOf({ code: 'NOKTRY', name: 'Norveç kronu', sub: '' }).name).toBe('Norveç kronu');
  });
  it('translates opening hours', () => {
    expect(hoursOf({ label: 'Yaz dönemi', value: "23:00'e kadar açık" })).toEqual({ label: 'Summer', value: 'Open until 23:00' });
    expect(hoursOf({ label: 'Hafta içi', value: '09:00 - 18:00' })).toEqual({ label: 'Weekdays', value: '09:00 - 18:00' });
    expect(hoursOf({ label: 'Yaz dönemi', value: "23:00'e kadar açık" }, 'tr').label).toBe('Yaz dönemi');
  });
});
