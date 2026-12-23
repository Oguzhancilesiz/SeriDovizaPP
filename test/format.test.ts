import { describe, expect, it } from 'vitest';

import { clock, day, display, fmt, isOlder, isToday, parseAmount } from '@/lib/format';

describe('fmt', () => {
  it('groups and rounds per language', () => {
    expect(fmt(6019.04, 2, 'tr')).toBe('6.019,04');
    expect(fmt(6019.04, 2, 'en')).toBe('6,019.04');
    expect(fmt(201441, 0, 'tr')).toBe('201.441');
    expect(fmt(1.005, 2, 'tr')).toBe('1,01');
    expect(fmt(0.3146, 4, 'tr')).toBe('0,3146');
  });
});

describe('parseAmount', () => {
  it('reads Turkish and English typing', () => {
    expect(parseAmount('1.500,5', '1500.', 'tr')).toBe('1500.5');
    expect(parseAmount('1,500.5', '1500.', 'en')).toBe('1500.5');
    expect(parseAmount('12.', '12', 'tr')).toBe('12.');
    expect(parseAmount('12,', '12', 'en')).toBe('12.');
  });
  it('survives deleting next to a group mark', () => {
    // "1.500" with the last digits removed one by one
    expect(parseAmount('1.50', '1500', 'tr')).toBe('150');
    expect(parseAmount('15', '150', 'tr')).toBe('15');
  });
  it('drops letters, extra zeros and more than 2 decimals', () => {
    expect(parseAmount('007a', '', 'tr')).toBe('7');
    expect(parseAmount('1,239', '1.23', 'tr')).toBe('1.23');
    expect(parseAmount(',5', '', 'tr')).toBe('0.5');
    expect(parseAmount('', '5', 'tr')).toBe('');
  });
  it('shows what was typed', () => {
    expect(display('1500.5', 'tr')).toBe('1.500,5');
    expect(display('1500.', 'tr')).toBe('1.500,');
  });
});

describe('time and versions', () => {
  const late = Date.UTC(2026, 11, 23, 21, 30);
  it('uses Istanbul time', () => {
    expect(clock(late)).toBe('00:30');
    expect(day(late, 'tr')).toBe('24 Ara');
    expect(isToday(late, Date.UTC(2026, 11, 23, 20, 0))).toBe(false);
    expect(isToday(late, Date.UTC(2026, 11, 24, 8, 0))).toBe(true);
  });
  it('compares versions and never blocks on a bad value', () => {
    expect(isOlder('1.0.0', '1.0.1')).toBe(true);
    expect(isOlder('1.10.0', '1.9')).toBe(false);
    expect(isOlder('1.0', '1.0.0')).toBe(false);
    expect(isOlder('1.0.0', '')).toBe(false);
    expect(isOlder('1.0.0', 'yeni')).toBe(false);
  });
});
