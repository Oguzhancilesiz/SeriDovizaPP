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
import { weekday } from '@/lib/format';
import { shopState } from '@/lib/hours';
import { hoursOf, lang, t } from '@/lib/i18n';
import { Icon, type IconName } from '@/ui/Icon';
import { Button, Hero, Tap, toast, ToastHost } from '@/ui/kit';
import { Text } from '@/ui/Text';
import { brand, useColors } from '@/ui/theme';
import { appVersion } from '@/ui/UpdateGate';

const open = (url: string) => Linking.openURL(url).catch(() => toast(t.openFailed));
const page = (path: string) => WebBrowser.openBrowserAsync(SITE + path, { toolbarColor: '#08131A', controlsColor: brand.gold }).catch(() => open(SITE + path));

function Line({ icon, title, sub, value, onPress }: { icon: IconName; title: string; sub?: string; value?: string; onPress?: () => void }) {
  const c = useColors();
  const body = (
    <>
      <Icon name={icon} size={24} color={c.ink} />
      <View style={{ flex: 1 }}>
        <Text w="semibold">{title}</Text>
        {!!sub && <Text size={14} color={c.muted}>{sub}</Text>}
      </View>
      {!!value && <Text color={c.muted}>{value}</Text>}
      {onPress && <Icon name="right" size={18} color={c.muted} />}
    </>
  );
  const style = [styles.line, { minHeight: sub ? 68 : 58 }];
  return onPress ? <Tap onPress={onPress} style={style}>{body}</Tap> : <View style={style}>{body}</View>;
}

/** Open or closed right now, with the day drawn as a line. Without readable hours only the name of the shop is shown. */
function Now({ hours, address }: { hours: { label: string; value: string }[]; address: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 20_000);
    return () => clearInterval(timer);
  }, []);
  const state = shopState(hours, now);
  if (!state)
    return (
      <>
        <Text w="semibold" size={36} color={brand.onHero} accessibilityRole="header" style={{ letterSpacing: -1.2 }}>{t.shopTitle}</Text>
        <Text color={brand.onHeroMuted} style={{ marginTop: 10 }}>{address}</Text>
      </>
    );
  return (
    <>
      <Text size={15} color={brand.onHeroMuted}>{t.shopTitle}</Text>
      <Text w="semibold" size={64} color={brand.onHero} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1} accessibilityRole="header" style={{ letterSpacing: -3 }}>{state.open ? t.weAreOpen : t.weAreClosed}</Text>
      <Text size={17} color={brand.onHeroMuted}>{state.open ? t.closesIn(Math.floor(state.minutesLeft / 60), state.minutesLeft % 60) : t.opens(state.opens.inDays, weekday(state.opens.weekday, lang), state.opens.at)}</Text>
      {state.open && (
        <View accessible={false}>
          <View style={styles.track}>
            <View style={[styles.passed, { width: `${state.progress * 100}%` }]} />
            <View style={[styles.knob, { left: `${state.progress * 100}%` }]} />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text w="semibold" size={15} color={brand.onHero}>{state.from}</Text>
            <Text w="semibold" size={15} color={brand.onHero}>{state.to}</Text>
          </View>
        </View>
      )}
    </>
  );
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
  // "X Mahallesi Y Caddesi No:1, Şişli / İstanbul" reads better with the street first; any other address stays as written.
  const parts = /^(.+? Mahallesi),? (.+?), ([^,]+)$/.exec(contact.address);
  const [street, district] = parts ? [parts[2]!, `${parts[1]}, ${parts[3]}`] : [contact.address, undefined];
  // The App Store address exists only after release; Google Play's is known from the app id.
  const rate = Platform.OS === 'ios' ? appStore && `${appStore}${appStore.includes('?') ? '&' : '?'}action=write-review` : 'https://play.google.com/store/apps/details?id=com.seridoviz.app';
  const list = useRef<ScrollViewInstance>(null);
  useScrollToTop(list as unknown as Parameters<typeof useScrollToTop>[0]);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ height: top, backgroundColor: c.hero }} />
      <ScrollView ref={list} contentContainerStyle={{ paddingBottom: 28 }}>
        <View style={{ position: 'absolute', left: 0, right: 0, top: -600, height: 601, backgroundColor: c.hero }} />
        <Hero style={styles.top}>
          <Now hours={contact.hours} address={contact.address} />
        </Hero>
        <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10 }}>
          <Button icon="way" label={t.directions} onPress={() => open(contact.mapLink)} style={{ flex: 1 }} />
          <Button soft compact icon="phone" label={t.call} onPress={() => open(contact.phoneLink)} />
        </View>
        <View style={{ paddingHorizontal: 22 }}>
          <Line icon="pin" title={street} sub={district} onPress={() => open(contact.mapLink)} />
          {contact.hours.length > 0 && <Line icon="clock" title={t.hoursTitle} sub={[...contact.hours.map(h => hoursOf(h)).map(h => `${h.label}: ${h.value}`), t.holidays].join('\n')} />}
          <Line icon="phone" title={contact.phone} sub={t.callHint} onPress={() => open(contact.phoneLink)} />
          <Line icon="id" title={t.idTitle} sub={t.idText} />
          <Line icon="counter" title={t.counterTitle} sub={t.counterText} />
          <Line icon="question" title={t.faq} onPress={() => page('/FAQ')} />
          <Line icon="mail" title={t.write} onPress={() => page('/Contact')} />
          <Line icon="share" title={t.recommend} onPress={() => Share.share({ message: t.recommendText }).catch(() => {})} />
          {!!rate && <Line icon="star" title={t.rate} onPress={() => open(rate)} />}
          <Line icon="theme" title={t.appearance} value={t[theme]} onPress={() => router.push('/gorunum')} />
          <Line icon="shield" title={t.privacy} onPress={() => page('/Home/Gizlilik')} />
          {adForm && <Line icon="info" title={t.adChoices} onPress={showPrivacyForm} />}
          <Text size={13} color={c.muted} style={{ marginTop: 16 }}>{t.version(appVersion)}</Text>
        </View>
      </ScrollView>
      <ToastHost bottom={20} />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: 22, paddingTop: 16, paddingBottom: 30, borderBottomLeftRadius: 34, borderBottomRightRadius: 34 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 9 },
  track: { height: 10, marginTop: 28, marginBottom: 14, borderRadius: 5, backgroundColor: brand.onHeroSoft },
  passed: { height: 10, borderRadius: 5, backgroundColor: brand.gold },
  knob: { position: 'absolute', top: -6, marginLeft: -11, width: 22, height: 22, borderRadius: 11, backgroundColor: '#FFFFFF', borderWidth: 5, borderColor: brand.gold },
});
