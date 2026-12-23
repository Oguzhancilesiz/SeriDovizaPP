import { useColorScheme } from 'react-native';

import { prefsStore } from '@/data/prefs';
import { useStore } from '@/data/store';

/** Same palette as seridoviz.com. `green*` and `gold` are brand surfaces and do not change with the theme. */
export const brand = {
  green: '#0f332c',
  green2: '#1a443a',
  green3: '#0a2620',
  gold: '#d3ad4c',
  onGold: '#1c1503',
  onGreen: '#ffffff',
  onGreenMuted: '#c8d8d2',
  liveDot: '#5ed29a',
  warn: '#f0c987',
};

const light = {
  dark: false,
  bg: '#ffffff', ink: '#12211d', muted: '#54665f', line: '#e1e8e4', soft: '#f1f5f3', sell: '#12211d',
  accent: '#8a6716', chip: brand.green, onChip: '#ffffff', chart: brand.green, handle: '#c6d1cc',
  up: '#12734a', upBg: '#1c8a5b24', down: '#b23a25', downBg: '#b23a251f', bannerBg: '#d3ad4c2e', bannerInk: '#5c4408',
};
export type Colors = typeof light;
const dark: Colors = {
  dark: true,
  bg: brand.green3, ink: '#ffffff', muted: '#a9beb6', line: '#ffffff1a', soft: brand.green, sell: brand.gold,
  accent: brand.gold, chip: brand.gold, onChip: brand.onGold, chart: brand.gold, handle: '#ffffff40',
  up: '#7fe0b0', upBg: '#5ed29a26', down: '#ffab99', downBg: '#ff8a7326', bannerBg: '#d3ad4c24', bannerInk: '#f0d9a3',
};

export function useColors(): Colors {
  const system = useColorScheme();
  const choice = useStore(prefsStore, s => s.theme);
  return (choice === 'system' ? system : choice) === 'dark' ? dark : light;
}

/** Tab screens on the green background use the dark set whatever the theme is. */
export const onGreen = dark;

export const font = {
  regular: 'Archivo-Regular',
  medium: 'Archivo-Medium',
  semibold: 'Archivo-SemiBold',
  bold: 'Archivo-Bold',
  display: 'Archivo-Display',
  num: 'Archivo-Num',
} as const;
