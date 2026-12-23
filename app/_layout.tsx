import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { loadConfig } from '@/data/config';
import { startFeed } from '@/data/feed';
import { loadHabits } from '@/data/habits';
import { loadPrefs, prefsStore } from '@/data/prefs';
import { useStore } from '@/data/store';
import { useColors } from '@/ui/theme';
import { Shortcuts } from '@/ui/Shortcuts';
import { UpdateGate } from '@/ui/UpdateGate';

SplashScreen.preventAutoHideAsync().catch(() => {});

export const unstable_settings = { initialRouteName: '(tabs)' };

export default function Root() {
  const c = useColors();
  const [fonts, fontError] = useFonts({
    'Archivo-Regular': require('../assets/fonts/Archivo-Regular.ttf'),
    'Archivo-Medium': require('../assets/fonts/Archivo-Medium.ttf'),
    'Archivo-SemiBold': require('../assets/fonts/Archivo-SemiBold.ttf'),
    'Archivo-Bold': require('../assets/fonts/Archivo-Bold.ttf'),
    'Archivo-Display': require('../assets/fonts/Archivo-Display.ttf'),
    'Archivo-Num': require('../assets/fonts/Archivo-Num.ttf'),
  });
  const prefs = useStore(prefsStore, s => s.loaded);
  const ready = prefs && (fonts || !!fontError);

  useEffect(() => {
    loadPrefs();
    loadConfig();
    loadHabits();
    return startFeed();
  }, []);
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;
  const sheet = { presentation: 'formSheet', sheetAllowedDetents: 'fitToContents', sheetCornerRadius: 26, sheetGrabberVisible: false, contentStyle: { backgroundColor: c.bg } } as const;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="light" />
      <UpdateGate>
        <Stack screenOptions={{ headerShown: false, statusBarStyle: 'light', contentStyle: { backgroundColor: c.bg } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="urun/[code]" options={sheet} />
          <Stack.Screen name="sec" options={{ ...sheet, sheetAllowedDetents: [0.75, 1] }} />
          <Stack.Screen name="gorunum" options={sheet} />
          <Stack.Screen name="sirala" options={sheet} />
        </Stack>
        <Shortcuts />
      </UpdateGate>
    </GestureHandlerRootView>
  );
}
