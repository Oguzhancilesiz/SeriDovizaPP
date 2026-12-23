import { useRouter, useScrollToTop } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useRef, useState } from 'react';
import { Linking, Platform, ScrollView, Share, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { privacyFormNeeded, showPrivacyForm } from '@/ads/admob';
import { SITE } from '@/data/api';
import { configStore } from '@/data/config';
import { prefsStore } from '@/data/prefs';
import { useStore } from '@/data/store';
import { hoursOf, t } from '@/lib/i18n';
import { Icon, type IconName } from '@/ui/Icon';
import { Button, Guilloche, Tap, toast, ToastHost } from '@/ui/kit';
import { Text } from '@/ui/Text';
import { brand, useColors } from '@/ui/theme';
import { appVersion } from '@/ui/UpdateGate';

const open = (url: string) => Linking.openURL(url).catch(() => toast(t.openFailed));
const page = (path: string) => WebBrowser.openBrowserAsync(SITE + path, { toolbarColor: brand.green, controlsColor: brand.gold }).catch(() => open(SITE + path));

function Line({ icon, title, sub, value, onPress }: { icon: IconName; title: string; sub?: string; value?: string; onPress?: () => void }) {
  const c = useColors();
  const body = (
    <>
      <Icon name={icon} color={c.accent} />
      <View style={{ flex: 1 }}>
        <Text w="semibold">{title}</Text>
        {!!sub && <Text size={14.5} color={c.muted}>{sub}</Text>}
      </View>
      {!!value && <Text color={c.muted}>{value}</Text>}
      {onPress && <Icon name="right" size={18} color={c.muted} />}
    </>
  );
  const style = [styles.line, { borderColor: c.line, minHeight: sub ? 72 : 60 }];
  return onPress ? <Tap onPress={onPress} style={style}>{body}</Tap> : <View style={style}>{body}</View>;
}

export default function Shop() {
  const c = useColors();
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  const contact = useStore(configStore, s => s.contact);
  const theme = useStore(prefsStore, s => s.theme);
  const appStore = useStore(configStore, s => s.appStoreUrl);
  const hasAds = useStore(configStore, s => !!(s.ads.banner || s.ads.interstitial));
  const [adForm, setAdForm] = useState(false);
  useEffect(() => {
    if (hasAds) privacyFormNeeded().then(setAdForm);
  }, [hasAds]);
  // The App Store address exists only after release; Google Play's is known from the app id.
  const rate = Platform.OS === 'ios' ? appStore && `${appStore}${appStore.includes('?') ? '&' : '?'}action=write-review` : 'https://play.google.com/store/apps/details?id=com.seridoviz.app';
  const list = useRef<ScrollViewInstance>(null);
  useScrollToTop(list as unknown as Parameters<typeof useScrollToTop>[0]);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ height: top, backgroundColor: brand.green }} />
      <ScrollView ref={list} contentContainerStyle={{ paddingBottom: 28 }}>
        <View style={styles.top}>
          <View style={{ position: 'absolute', left: 0, right: 0, top: -600, height: 600, backgroundColor: brand.green }} />
          <Guilloche x={85} y={-155 - top} />
          <Text w="display" size={31} color={brand.onGreen} accessibilityRole="header">{t.shopTitle}</Text>
          <Text color={brand.onGreenMuted} selectable style={{ marginTop: 10, marginBottom: 22, lineHeight: 23 }}>{contact.address}</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button icon="pin" label={t.directions} onPress={() => open(contact.mapLink)} style={{ flex: 1.5 }} />
            <Button icon="phone" outline label={t.call} onPress={() => open(contact.phoneLink)} style={{ flex: 1 }} />
          </View>
        </View>
        <View style={{ paddingHorizontal: 18, paddingTop: 4 }}>
          {contact.hours.map(h => hoursOf(h)).map(h => <Line key={h.label + h.value} icon="clock" title={h.label} sub={h.value} />)}
          <Line icon="phone" title={contact.phone} sub={t.callHint} onPress={() => open(contact.phoneLink)} />
          <Line icon="id" title={t.idTitle} sub={t.idText} />
          <Line icon="counter" title={t.counterTitle} sub={t.counterText} />
          <View style={{ height: 22 }} />
          <Line icon="question" title={t.faq} onPress={() => page('/FAQ')} />
          <Line icon="mail" title={t.write} onPress={() => page('/Contact')} />
          <Line icon="share" title={t.recommend} onPress={() => Share.share({ message: t.recommendText }).catch(() => {})} />
          {!!rate && <Line icon="star" title={t.rate} onPress={() => open(rate)} />}
          <Line icon="theme" title={t.appearance} value={t[theme]} onPress={() => router.push('/gorunum')} />
          <Line icon="shield" title={t.privacy} onPress={() => page('/Home/Gizlilik')} />
          {adForm && <Line icon="info" title={t.adChoices} onPress={showPrivacyForm} />}
          <Text size={14} color={c.muted} style={{ marginTop: 18 }}>{t.version(appVersion)}</Text>
        </View>
      </ScrollView>
      <ToastHost bottom={20} />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { backgroundColor: brand.green, paddingHorizontal: 18, paddingTop: 14, paddingBottom: 26 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 16, borderBottomWidth: 1, paddingVertical: 10 },
});
