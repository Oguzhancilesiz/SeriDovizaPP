import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { adBreak } from '@/ads/admob';
import { calcStore, canCalculate } from '@/data/calc';
import { configStore } from '@/data/config';
import { MAX_PINNED, prefsStore } from '@/data/prefs';
import { quotesStore } from '@/data/quotes';
import { useStore } from '@/data/store';
import { clock, day, fmt } from '@/lib/format';
import { inSentence, lang, nameOf, t } from '@/lib/i18n';
import { History } from '@/ui/History';
import { Icon } from '@/ui/Icon';
import { Button, Price, Sheet, Tap, ToastHost } from '@/ui/kit';
import { Mark } from '@/ui/Mark';
import { pinWithToast } from '@/ui/pin';
import { Text } from '@/ui/Text';
import { brand, useColors } from '@/ui/theme';

export default function Product() {
  const c = useColors();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { code } = useLocalSearchParams<{ code: string }>();
  const q = useStore(quotesStore, s => s.byCode[code]);
  const at = useStore(quotesStore, s => s.pricedAt);
  const mine = useStore(prefsStore, s => s.pinned);
  const shopBoard = useStore(configStore, s => s.pinned);
  // Closing this page is the app's natural pause; going on to the calculator is not.
  const busy = useRef(false);
  useEffect(
    () => () => {
      if (!busy.current) adBreak();
    },
    [],
  );
  if (!q)
    return (
      <Sheet>
        <Text color={c.muted} style={{ paddingVertical: 24 }}>{t.priceMissing}</Text>
      </Sheet>
    );
  const n = nameOf(q);
  const pins = mine ?? shopBoard;
  const pinned = pins.includes(code);
  const full = !pinned && pins.length >= MAX_PINNED;
  const bid = fmt(q.bid, q.decimals, lang), ask = fmt(q.ask, q.decimals, lang);
  const share = () => Share.share({ message: t.shareText(n.name, bid, ask, `${day(at, lang)} ${clock(at)}`, encodeURIComponent(code)) }).catch(() => {});
  const calculate = () => {
    busy.current = true;
    const { target } = calcStore.get();
    calcStore.set({ product: code, target: target === code ? null : target, raw: q.group === 'doviz' ? '100' : '1' });
    router.dismissTo('/hesapla');
  };
  return (
    <Sheet>
      <View style={styles.head}>
        <Mark icon={q.icon} size={44} />
        <View style={{ flex: 1 }}>
          <Text w="semibold" size={22}>{n.name}</Text>
          {!!n.sub && <Text size={15} color={c.muted}>{n.sub}</Text>}
        </View>
        <Tap accessibilityLabel={pinned ? t.unpin : t.pin} accessibilityState={{ selected: pinned }} onPress={() => pinWithToast(code)} style={[styles.icon, { backgroundColor: c.soft }]}>
          <Icon name="star" color={pinned ? c.accent : c.ink} fill={pinned ? brand.gold : 'none'} />
        </Tap>
        <Tap accessibilityLabel={t.share} onPress={share} style={[styles.icon, { backgroundColor: c.soft }]}>
          <Icon name="share" color={c.ink} />
        </Tap>
      </View>
      {full && <Text size={14} color={c.muted} style={{ marginTop: 10 }}>{t.pinFull}</Text>}
      <View style={styles.prices}>
        <View style={{ flex: 1, paddingRight: 14 }}>
          <Text size={15} color={c.muted}>{t.buy}</Text>
          <Price align="left" value={q.bid} text={bid} color={c.ink} size={38} />
          <Text size={14} color={c.muted}>{t.buyHint}</Text>
        </View>
        <View style={{ flex: 1, paddingLeft: 20, borderLeftWidth: 1, borderColor: c.line }}>
          <Text size={15} color={c.muted}>{t.sell}</Text>
          <Price align="left" value={q.ask} text={ask} color={c.sell} size={38} />
          <Text size={14} color={c.muted}>{t.sellHint}</Text>
        </View>
      </View>
      <History quote={q} />
      {canCalculate(q) && <Button label={t.calcProduct(lang === 'en' ? inSentence(n.name) : n.name)} onPress={calculate} style={{ marginTop: 14 }} />}
      <ToastHost bottom={bottom + 84} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  prices: { flexDirection: 'row', marginTop: 22, marginBottom: 20 },
});
