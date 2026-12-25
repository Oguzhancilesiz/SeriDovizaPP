import { useRouter } from 'expo-router';
import * as StoreReview from 'expo-store-review';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { calcStore, convert, pressKey } from '@/data/calc';
import { timeToAskRating } from '@/data/habits';
import { quotesStore } from '@/data/quotes';
import { useStore } from '@/data/store';
import { display, fmt } from '@/lib/format';
import { inSentence, lang, nameOf, t } from '@/lib/i18n';
import { Icon } from '@/ui/Icon';
import { Hero, Segments, tapFeedback, Tap } from '@/ui/kit';
import { Mark } from '@/ui/Mark';
import { Ruler } from '@/ui/Ruler';
import { Text } from '@/ui/Text';
import { brand, useColors } from '@/ui/theme';

/** After a finished calculation, a returning user may be asked to rate the app. The store decides whether to show it. */
async function askRating() {
  if (Platform.OS === 'web' || !Number(calcStore.get().raw) || !(await StoreReview.hasAction().catch(() => false)) || !timeToAskRating()) return;
  StoreReview.requestReview().catch(() => {});
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'];

export default function Calculate() {
  const c = useColors();
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const small = height < 740;
  const { mode, raw, product, target } = useStore(calcStore, s => s);
  const p = useStore(quotesStore, s => s.byCode[product]);
  const g = useStore(quotesStore, s => (target ? s.byCode[target] : undefined));
  const loaded = useStore(quotesStore, s => s.codes.length > 0);
  const amount = Number(raw) || 0;
  const ready = p && (!target || g);
  const result = !amount ? t.enterAmount : !ready ? '…' : `${fmt(convert(amount, mode, p, g ?? null), 2, lang)} ${g ? inSentence(nameOf(g).name) : '₺'}`;

  // An amount that was not typed here (ruler, another screen) is replaced by the first digit.
  const [typed, setTyped] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const settle = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(askRating, 4000);
  };
  const press = (key: string) => {
    tapFeedback();
    const next = pressKey(raw, key, typed !== raw);
    setTyped(next);
    calcStore.set({ raw: next });
    settle();
  };
  const pick = (side: 'product' | 'target') => router.push({ pathname: '/sec', params: { side } });

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Hero style={[styles.hero, { paddingTop: top + 8 }]}>
        <Segments strong items={[{ key: 'sell', label: t.iSell }, { key: 'buy', label: t.iBuy }]} value={mode} onChange={m => calcStore.set({ mode: m })} />
        <View style={[styles.line, { paddingVertical: small ? 6 : 14 }]}>
          {p && <Mark icon={p.icon} size={44} />}
          <Text w="semibold" size={small ? 52 : 70} num={false} color={raw ? brand.onHero : '#FFFFFF59'} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1} accessibilityLabel={`${t.amount} ${display(raw, lang)}`} style={{ flex: 1, letterSpacing: -2.5 }}>
            {display(raw, lang) || '0'}
          </Text>
          <Tap hitSlop={12} accessibilityLabel={`${t.pickProduct}: ${p ? nameOf(p).name : ''}`} onPress={() => pick('product')} style={styles.choose}>
            <Text w="semibold" color={brand.onHero} numberOfLines={2} style={{ flexShrink: 1, textAlign: 'right' }}>{p ? nameOf(p).name : ''}</Text>
            <Icon name="down" size={17} color={brand.onHero} />
          </Tap>
        </View>
        <View style={styles.result} accessibilityLiveRegion="polite">
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text size={15} color={brand.onHeroMuted} style={{ flex: 1 }}>{mode === 'sell' ? t.wePay : t.youPay}</Text>
            <Tap hitSlop={12} accessibilityLabel={`${t.pickTarget} ${g ? nameOf(g).name : t.lira}`} onPress={() => pick('target')} style={styles.choose}>
              <Text w="semibold" size={15} color={brand.onHero} numberOfLines={1}>{g ? nameOf(g).name : t.lira}</Text>
              <Icon name="down" size={16} color={brand.onHero} />
            </Tap>
          </View>
          <Text w="semibold" size={small ? 34 : 44} color={brand.gold} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1} style={{ letterSpacing: -1.6, marginVertical: 2 }}>{result}</Text>
          <Text size={15} color={p || !loaded ? brand.onHeroMuted : brand.warn}>{p ? t.unit(inSentence(nameOf(p).name), fmt(mode === 'sell' ? p.bid : p.ask, p.decimals, lang)) : loaded ? t.priceMissing : ' '}</Text>
        </View>
      </Hero>
      <View style={{ paddingTop: small ? 10 : 18 }}>
        <Ruler amount={amount} group={p?.group} onChange={n => { calcStore.set({ raw: n ? String(n) : '' }); settle(); }} />
        {!small && <Text size={13.5} color={c.muted} style={{ textAlign: 'center' }}>{t.slide}</Text>}
      </View>
      <View style={styles.keys}>
        {KEYS.map(k => (
          <Tap
            key={k}
            accessibilityLabel={k === 'back' ? t.backspace : k === '.' ? (lang === 'tr' ? ',' : '.') : k}
            onPress={() => press(k)}
            onLongPress={k === 'back' ? () => { tapFeedback(); setTyped(''); calcStore.set({ raw: '' }); } : undefined}
            style={styles.key}>
            {k === 'back' ? <Icon name="back" size={27} color={c.ink} /> : <Text w="semibold" size={26} maxFontSizeMultiplier={1.2}>{k === '.' ? (lang === 'tr' ? ',' : '.') : k}</Text>}
          </Tap>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderBottomLeftRadius: 34, borderBottomRightRadius: 34, paddingHorizontal: 20, paddingBottom: 20 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  choose: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: 140 },
  result: { borderTopWidth: 1, borderColor: '#FFFFFF24', paddingTop: 14 },
  keys: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 20, paddingTop: 4, maxHeight: 290 },
  key: { width: '33.33%', height: '25%', alignItems: 'center', justifyContent: 'center', borderRadius: 20 },
});
