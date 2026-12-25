import { describe, expect, it } from 'vitest';

import { pressKey, rulerOf } from '@/data/calc';

const type = (keys: string, start = '', fresh = false) => [...keys].reduce((raw, k, i) => pressKey(raw, k === '<' ? 'back' : k, fresh && !i), start);

describe('keypad', () => {
  it('types an amount with at most two decimals', () => {
    expect(type('1250.755')).toBe('1250.75');
    expect(type('1..5')).toBe('1.5');
    expect(type('.5')).toBe('0.5');
    expect(type('007')).toBe('7');
    expect(type('12345678901')).toBe('123456789');
  });
  it('replaces an amount that was not typed, but deletes from it', () => {
    expect(type('25', '100', true)).toBe('25');
    expect(type('<', '100', true)).toBe('10');
    expect(type('<<', '7')).toBe('');
  });
  it('has ruler steps that divide its length', () => {
    for (const g of ['doviz', 'altin', 'sarrafiye'] as const) expect(rulerOf(g).max % (rulerOf(g).step * 5)).toBe(0);
  });
});
