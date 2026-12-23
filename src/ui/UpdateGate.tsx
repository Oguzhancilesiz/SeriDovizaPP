import Constants from 'expo-constants';
import type { ReactNode } from 'react';
import { Linking, Platform, View } from 'react-native';

import { configStore } from '@/data/config';
import { useStore } from '@/data/store';
import { isOlder } from '@/lib/format';
import { t } from '@/lib/i18n';

import { Button } from './kit';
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
    <View style={{ flex: 1, backgroundColor: brand.green, justifyContent: 'center', padding: 28, gap: 12 }}>
      <Text w="display" size={31} color={brand.onGreen}>{t.updateTitle}</Text>
      <Text size={17} color={brand.onGreenMuted} style={{ marginBottom: 16 }}>{t.updateText}</Text>
      <Button label={t.updateButton} onPress={() => Linking.openURL(url).catch(() => {})} />
    </View>
  );
}
