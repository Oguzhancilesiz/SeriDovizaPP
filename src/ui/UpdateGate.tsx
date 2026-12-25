import Constants from 'expo-constants';
import type { ReactNode } from 'react';
import { Linking, Platform } from 'react-native';

import { configStore } from '@/data/config';
import { useStore } from '@/data/store';
import { isOlder } from '@/lib/format';
import { t } from '@/lib/i18n';

import { Button, Hero } from './kit';
import { Text } from './Text';
import { brand } from './theme';

export const appVersion = Constants.expoConfig?.version ?? '1.0.0';

/** Blocks a version the site no longer supports (minVersion in the site's admin panel). */
export function UpdateGate({ children }: { children: ReactNode }) {
  const min = useStore(configStore, s => s.minVersion);
  const ios = useStore(configStore, s => s.appStoreUrl);
  if (!isOlder(appVersion, min)) return <>{children}</>;
  const store = ios || 'https://apps.apple.com/tr/search?term=seri%20d%C3%B6viz';
  const url = Platform.OS === 'ios' ? store : 'https://play.google.com/store/apps/details?id=com.seridoviz.app';
  return (
    <Hero style={{ flex: 1, justifyContent: 'center', padding: 28, gap: 12 }}>
      <Text w="semibold" size={34} color={brand.onHero}>{t.updateTitle}</Text>
      <Text size={17} color={brand.onHeroMuted} style={{ marginBottom: 16 }}>{t.updateText}</Text>
      <Button gold label={t.updateButton} onPress={() => Linking.openURL(url).catch(() => {})} />
    </Hero>
  );
}
