import { useColorScheme } from 'react-native';

import { prefsStore } from '@/data/prefs';
import { useStore } from '@/data/store';

/** "Canlı" look, shared with seridoviz.com. Dark tops and gold are the brand and stay in both themes. */
export const brand = {
  gold: '#FFD166',
  onGold: '#241A05',
  onHero: '#FFFFFF',
  onHeroMuted: '#B9C6CD',
  onHeroSoft: '#FFFFFF22',
  live: '#3DDC97',
  warn: '#FFC78A',
};

const light = {
  dark: false,
  hero: '#0E2430', hero2: '#08131A',
  bg: '#FFFFFF', ink: '#08131A', muted: '#5B6972', line: '#E6EBEE', soft: '#EEF2F4',
  accent: '#0B8F5C', up: '#0B8F5C', upGlow: '#0B8F5C2E', down: '#C93434', downGlow: '#C9343426',
  cta: '#08131A', onCta: '#FFD166', handle: '#C5CFD4',
};
export type Colors = typeof light;
const dark: Colors = {
  dark: true,
  hero: '#0B1C25', hero2: '#050D12',
  bg: '#0D1B23', ink: '#F2F6F8', muted: '#8FA0AA', line: '#1E313C', soft: '#182A34',
  accent: '#3DDC97', up: '#3DDC97', upGlow: '#3DDC9738', down: '#FF7F7F', downGlow: '#FF6B6B33',
  cta: '#FFD166', onCta: '#241A05', handle: '#3A4D58',
};

export function useColors(): Colors {
  const system = useColorScheme();
  const choice = useStore(prefsStore, s => s.theme);
  return (choice === 'system' ? system : choice) === 'dark' ? dark : light;
}

export const font = { regular: 'Sora-Regular', semibold: 'Sora-SemiBold', bold: 'Sora-Bold' } as const;
