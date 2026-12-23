import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/lib/i18n';
import { Icon, type IconName } from '@/ui/Icon';
import { tapFeedback } from '@/ui/kit';
import { onGreen, useColors, type Colors } from '@/ui/theme';

const options = (title: string, icon: IconName, c: Colors, bottom: number) => ({
  title,
  // `color` belongs to the open screen, whose bar may be green while this icon's own screen is white.
  tabBarIcon: ({ focused, color }: { focused: boolean; color: ColorValue }) => <Icon name={icon} size={24} color={focused ? c.accent : String(color)} />,
  tabBarActiveTintColor: c.ink,
  tabBarInactiveTintColor: c.muted,
  tabBarStyle: { backgroundColor: c.bg, borderTopColor: c.line, elevation: 0, height: 58 + bottom, paddingTop: 5 },
});

export default function TabsLayout() {
  const c = useColors();
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarLabelStyle: { fontFamily: 'Archivo-Medium', fontSize: 13 }, tabBarHideOnKeyboard: true }} screenListeners={{ tabPress: tapFeedback }}>
      <Tabs.Screen name="index" options={options(t.rates, 'rates', c, bottom)} />
      <Tabs.Screen name="hesapla" options={options(t.calculate, 'calc', onGreen, bottom)} />
      <Tabs.Screen name="sube" options={options(t.shop, 'pin', c, bottom)} />
    </Tabs>
  );
}
