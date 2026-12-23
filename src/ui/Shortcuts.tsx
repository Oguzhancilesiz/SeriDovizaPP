import * as QuickActions from 'expo-quick-actions';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Linking, Platform } from 'react-native';

import { configStore } from '@/data/config';
import { t } from '@/lib/i18n';

const ios = Platform.OS === 'ios';
const items = [
  { id: 'calc', title: t.calculate, icon: ios ? 'symbol:plusminus' : 'kisayol_calc' },
  { id: 'map', title: t.directions, icon: ios ? 'symbol:mappin.and.ellipse' : 'kisayol_map' },
  { id: 'call', title: t.call, icon: ios ? 'symbol:phone' : 'kisayol_call' },
];

/** Menu shown when the app's icon is held on the home screen. */
export function Shortcuts() {
  const router = useRouter();
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const run = ({ id }: { id: string }) => {
      const { mapLink, phoneLink } = configStore.get().contact;
      if (id === 'calc') router.navigate('/hesapla');
      else Linking.openURL(id === 'map' ? mapLink : phoneLink).catch(() => {});
    };
    QuickActions.setItems(items).catch(() => {});
    if (QuickActions.initial) run(QuickActions.initial);
    const sub = QuickActions.addListener(run);
    return () => sub.remove();
  }, [router]);
  return null;
}
