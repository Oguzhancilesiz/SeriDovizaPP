import { describe, expect, it } from 'vitest';

import { shopState } from '@/lib/hours';

const hours = [{ label: 'Hafta içi', value: '09:00 - 18:00' }, { label: 'Cumartesi', value: '09:00 - 14:00' }, { label: 'Yaz dönemi', value: "23:00'e kadar açık" }];
const at = (iso: string) => Date.parse(iso + '+03:00');

describe('opening hours', () => {
  it('counts down to closing', () => {
    expect(shopState(hours, at('2026-12-23T09:41'))).toMatchObject({ open: true, from: '09:00', to: '18:00', minutesLeft: 499 });
    expect(shopState(hours, at('2026-12-26T14:00'))).toMatchObject({ open: false });
  });
  it('says when it opens next', () => {
    expect(shopState(hours, at('2026-12-23T08:00'))).toEqual({ open: false, opens: { inDays: 0, weekday: 3, at: '09:00' } });
    expect(shopState(hours, at('2026-12-23T18:00'))).toEqual({ open: false, opens: { inDays: 1, weekday: 4, at: '09:00' } });
    expect(shopState(hours, at('2026-12-26T15:00'))).toEqual({ open: false, opens: { inDays: 2, weekday: 1, at: '09:00' } });
  });
  it('makes no claim on summer evenings or without readable hours', () => {
    expect(shopState(hours, at('2026-07-15T20:00'))).toBeNull();
    expect(shopState(hours, at('2026-07-15T12:00'))).toMatchObject({ open: true });
    expect(shopState([], at('2026-12-23T12:00'))).toBeNull();
    expect(shopState([{ label: 'Bayram', value: 'Kapalı' }], at('2026-12-23T12:00'))).toBeNull();
  });
  it('reads single days and ranges', () => {
    const h = [{ label: 'Pazartesi - Cumartesi', value: '10:00 - 19:00' }, { label: 'Pazar', value: 'Kapalı' }];
    expect(shopState(h, at('2026-12-26T18:00'))).toMatchObject({ open: true, minutesLeft: 60 });
    expect(shopState(h, at('2026-12-27T12:00'))).toMatchObject({ opens: { inDays: 1 } });
  });
});
