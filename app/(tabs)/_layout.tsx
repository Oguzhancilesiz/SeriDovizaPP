import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/lib/i18n';
import { Icon, type IconName } from '@/ui/Icon';
import { tapFeedback } from '@/ui/kit';
import { font, useColors } from '@/ui/theme';

const options = (title: string, icon: IconName) => ({ title, tabBarIcon: ({ color }: { color: ColorValue }) => <Icon name={icon} size={24} color={String(color)} /> });

export default function TabsLayout() {
  const c = useColors();
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarLabelStyle: { fontFamily: font.semibold, fontSize: 12.5 },
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: { backgroundColor: c.bg, borderTopWidth: 0, elevation: 0, height: 58 + bottom, paddingTop: 6 },
      }}
      screenListeners={{ tabPress: tapFeedback }}>
      <Tabs.Screen name="index" options={options(t.rates, 'rates')} />
      <Tabs.Screen name="hesapla" options={options(t.calculate, 'swap')} />
      <Tabs.Screen name="sube" options={options(t.shop, 'pin')} />
    </Tabs>
  );
}
