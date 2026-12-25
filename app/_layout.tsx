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
    'Sora-Regular': require('../assets/fonts/Sora-Regular.ttf'),
    'Sora-SemiBold': require('../assets/fonts/Sora-SemiBold.ttf'),
    'Sora-Bold': require('../assets/fonts/Sora-Bold.ttf'),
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
  const sheet = { presentation: 'formSheet', sheetAllowedDetents: 'fitToContents', sheetCornerRadius: 30, sheetGrabberVisible: false, contentStyle: { backgroundColor: c.bg } } as const;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="light" />
      <UpdateGate>
        <Stack screenOptions={{ headerShown: false, statusBarStyle: 'light', contentStyle: { backgroundColor: c.bg } }}>
          <Stack.Screen name="(tabs)" />
          {/* Back only from the screen edge: on iOS 26 and later a swipe anywhere would close the page while a finger reads the chart. */}
          <Stack.Screen name="urun/[code]" options={{ fullScreenGestureEnabled: false }} />
          <Stack.Screen name="sec" options={{ ...sheet, sheetAllowedDetents: [0.75, 1] }} />
          <Stack.Screen name="gorunum" options={sheet} />
          <Stack.Screen name="sirala" options={sheet} />
        </Stack>
        <Shortcuts />
      </UpdateGate>
    </GestureHandlerRootView>
  );
}
