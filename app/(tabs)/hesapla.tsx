import { useRouter } from 'expo-router';
import * as StoreReview from 'expo-store-review';
import { useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { calcStore, convert } from '@/data/calc';
import { timeToAskRating } from '@/data/habits';
import { quotesStore } from '@/data/quotes';
import { useStore } from '@/data/store';
import type { Quote } from '@/data/types';
import { display, fmt, parseAmount } from '@/lib/format';
import { inSentence, lang, nameOf, t } from '@/lib/i18n';
import { Icon } from '@/ui/Icon';
import { Guilloche, Segments, tapFeedback, Tap } from '@/ui/kit';
import { Mark } from '@/ui/Mark';
import { Text } from '@/ui/Text';
import { brand } from '@/ui/theme';

/** After a finished calculation, a returning user may be asked to rate the app. The store decides whether to show it. */
async function askRating() {
  if (Platform.OS === 'web' || !Number(calcStore.get().raw) || !(await StoreReview.hasAction().catch(() => false)) || !timeToAskRating()) return;
  setTimeout(() => StoreReview.requestReview().catch(() => {}), 1200);
}

/** Whole coins and grams are traded in small counts, money in hundreds. */
const quick = (q: Quote | undefined) => (q?.group === 'sarrafiye' ? [1, 2, 5, 10] : q?.group === 'altin' ? [1, 5, 10, 50] : [100, 500, 1500, 5000]);

export default function Calculate() {
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  const box = useRef<TextInputInstance>(null);
  const { mode, raw, product, target } = useStore(calcStore, s => s);
  const p = useStore(quotesStore, s => s.byCode[product]);
  const g = useStore(quotesStore, s => (target ? s.byCode[target] : undefined));
  const loaded = useStore(quotesStore, s => s.codes.length > 0);
  const amount = Number(raw) || 0;
  const ready = p && (!target || g);
  const result = !amount ? t.enterAmount : !ready ? '…' : `${fmt(convert(amount, mode, p, g ?? null), 2, lang)} ${g ? inSentence(nameOf(g).name) : '₺'}`;
  const resultLabel = mode === 'sell' ? t.wePay : t.youPay;

  // The keyboard covers the result, so while typing it is shown in a bar right above the keys.
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const subs = [Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setTyping(true)), Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => { setTyping(false); askRating(); })];
    return () => subs.forEach(s => s.remove());
  }, []);

  const field = (label: string, onPress: () => void, q: Quote | undefined, lira?: boolean) => (
    <View style={{ flex: lira ? 1.18 : 1 }}>
      <Text size={15} color={brand.onGreenMuted}>{label}</Text>
      <Tap accessibilityLabel={`${label}: ${lira && !target ? t.lira : q ? nameOf(q).name : ''}`} onPress={() => { Keyboard.dismiss(); onPress(); }} style={styles.select}>
        {lira && !target ? <View style={styles.tl}><Text w="semibold" size={15} color="#ffffff">₺</Text></View> : q && <Mark icon={q.icon} size={28} />}
        <Text w="semibold" color="#12211d" numberOfLines={1} adjustsFontSizeToFit style={{ flex: 1 }}>{lira && !target ? t.lira : q ? nameOf(q).name : ''}</Text>
        <Icon name="down" size={18} color="#12211d" />
      </Tap>
    </View>
  );

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: brand.green }}>
      <Guilloche x={-7} y={519} size={1088} />
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingTop: top + 14, paddingHorizontal: 18, paddingBottom: 28 }}>
        <Text w="display" size={31} color={brand.onGreen} accessibilityRole="header">{t.howMuch}</Text>
        <View style={{ marginVertical: 20 }}>
          <Segments green items={[{ key: 'sell', label: t.iSell }, { key: 'buy', label: t.iBuy }]} value={mode} onChange={m => calcStore.set({ mode: m })} />
        </View>

        <Text size={15} color={brand.onGreenMuted}>{t.amount}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TextInput
            ref={box}
            value={display(raw, lang)}
            onChangeText={x => calcStore.set({ raw: parseAmount(x, raw, lang) })}
            keyboardType="decimal-pad"
            // On iOS "done" would add a second bar above the keys, in the wrong language.
            returnKeyType={Platform.OS === 'android' ? 'done' : undefined}
            placeholder="0"
            placeholderTextColor="#ffffff59"
            selectionColor={brand.gold}
            maxFontSizeMultiplier={1.1}
            accessibilityLabel={t.amount}
            style={[styles.input, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object)]}
          />
          {!!raw && (
            <Tap accessibilityLabel={t.clear} hitSlop={10} onPress={() => { calcStore.set({ raw: '' }); box.current?.focus(); }} style={styles.clear}>
              <Icon name="close" size={18} color={brand.onGreenMuted} />
            </Tap>
          )}
        </View>
        <View style={styles.quick}>
          {quick(p).map(n => {
            const on = amount === n;
            return (
              <Tap key={n} accessibilityState={{ selected: on }} onPress={() => { tapFeedback(); calcStore.set({ raw: String(n) }); }} style={[styles.chip, on && { borderColor: brand.gold }]}>
                <Text w="semibold" color={on ? brand.gold : brand.onGreen}>{fmt(n, 0, lang)}</Text>
              </Tap>
            );
          })}
        </View>

        <View style={{ flexDirection: 'row', gap: 12 }}>
          {field(t.product, () => router.push({ pathname: '/sec', params: { side: 'product' } }), p)}
          {field(mode === 'sell' ? t.inReturn : t.payWith, () => router.push({ pathname: '/sec', params: { side: 'target' } }), g, true)}
        </View>

        <View style={[styles.result, typing && { opacity: 0 }]} accessibilityLiveRegion="polite">
          <Text size={15} color={brand.onGreenMuted}>{resultLabel}</Text>
          <Text w="bold" num size={40} color={brand.gold} numberOfLines={1} adjustsFontSizeToFit style={{ marginVertical: 3, letterSpacing: -0.6 }}>
            {result}
          </Text>
          {p ? (
            <Text size={15} num color={brand.onGreenMuted}>{t.unit(inSentence(nameOf(p).name), fmt(mode === 'sell' ? p.bid : p.ask, p.decimals, lang))}</Text>
          ) : (
            loaded && <Text size={15} color={brand.warn}>{t.priceMissing}</Text>
          )}
        </View>
      </ScrollView>
      {typing && (
        <View style={styles.bar} accessibilityLiveRegion="polite">
          <View style={{ flex: 1 }}>
            <Text size={14} color={brand.onGreenMuted}>{resultLabel}</Text>
            <Text w="bold" num size={26} color={brand.gold} numberOfLines={1} adjustsFontSizeToFit style={{ letterSpacing: -0.4 }}>{result}</Text>
          </View>
          <Tap onPress={() => Keyboard.dismiss()} style={styles.done}>
            <Text w="bold" color={brand.onGold}>{t.done}</Text>
          </Tap>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  input: { flex: 1, padding: 0, height: 66, fontFamily: 'Archivo-Bold', fontSize: 54, letterSpacing: -1, color: '#ffffff', fontVariant: ['tabular-nums'] },
  clear: { width: 36, height: 36, borderRadius: 18, backgroundColor: brand.green2, alignItems: 'center', justifyContent: 'center' },
  quick: { flexDirection: 'row', gap: 8, marginTop: 10, marginBottom: 20 },
  chip: { flex: 1, minHeight: 44, borderRadius: 11, borderWidth: 1.5, borderColor: 'transparent', backgroundColor: brand.green2, alignItems: 'center', justifyContent: 'center' },
  select: { marginTop: 7, minHeight: 54, borderRadius: 12, backgroundColor: '#ffffff', flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 12 },
  tl: { width: 28, height: 28, borderRadius: 14, backgroundColor: brand.green, alignItems: 'center', justifyContent: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingVertical: 9, backgroundColor: brand.green3, borderTopWidth: 1, borderColor: '#ffffff2e' },
  done: { minHeight: 44, borderRadius: 11, paddingHorizontal: 18, justifyContent: 'center', backgroundColor: brand.gold },
  result: { marginTop: 24, paddingTop: 18, borderTopWidth: 1, borderColor: '#ffffff2e' },
});
