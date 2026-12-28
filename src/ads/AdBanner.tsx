import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { configStore } from '@/data/config';
import { useStore } from '@/data/store';
import { t } from '@/lib/i18n';
import { Text } from '@/ui/Text';
import { useColors } from '@/ui/theme';

import { loadAds, request, startAds, unitFor } from './admob';

/** Small ad under the price list. Takes no room until an ad has arrived. */
export function AdBanner() {
  const c = useColors();
  const unit = useStore(configStore, s => s.ads.banner);
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<'wait' | 'shown' | 'failed'>('wait');
  useEffect(() => {
    if (!unit) return;
    let alive = true;
    startAds().then(ok => alive && setReady(ok));
    return () => {
      alive = false;
    };
  }, [unit]);
  const ads = loadAds();
  if (!unit || !ads || !ready || state === 'failed') return null;
  const on = state === 'shown';
  return (
    <View style={{ backgroundColor: c.bg, alignItems: 'center', borderTopWidth: on ? 1 : 0, borderColor: c.line, paddingBottom: on ? 6 : 0, height: on ? undefined : 0, overflow: 'hidden' }}>
      <Text size={12} color={c.muted} style={{ alignSelf: 'flex-start', paddingHorizontal: 18, paddingVertical: 3 }}>{t.ad}</Text>
      <ads.BannerAd unitId={unitFor('banner', unit)} size={ads.BannerAdSize.ANCHORED_ADAPTIVE_BANNER} requestOptions={request()} onAdLoaded={() => setState('shown')} onAdFailedToLoad={() => setState(s => (s === 'shown' ? s : 'failed'))} />
    </View>
  );
}
