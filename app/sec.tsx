import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { calcStore, canCalculate } from '@/data/calc';
import { GROUPS } from '@/data/catalog';
import { quotesStore } from '@/data/quotes';
import { useStore } from '@/data/store';
import type { Quote } from '@/data/types';
import { fmt, plain } from '@/lib/format';
import { lang, nameOf, t } from '@/lib/i18n';
import { Icon } from '@/ui/Icon';
import { tapFeedback, Tap } from '@/ui/kit';
import { Mark } from '@/ui/Mark';
import { Text } from '@/ui/Text';
import { font, useColors } from '@/ui/theme';

/** Product picker. side "product": what is sold or bought; "target": what is paid in return; "open": search from the rates. */
export default function Pick() {
  const c = useColors();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { side } = useLocalSearchParams<{ side: 'product' | 'target' | 'open' }>();
  const codes = useStore(quotesStore, s => s.codes);
  const { product, target, mode } = useStore(calcStore, s => s);
  const forTarget = side === 'target', toOpen = side === 'open';
  const current = toOpen ? '' : forTarget ? target : product;
  const other = forTarget ? product : target;
  const [find, setFind] = useState('');
  const wanted = plain(find.trim());
  const matches = (...words: string[]) => !wanted || words.some(w => plain(w).includes(wanted));
  const all = codes.map(code => quotesStore.get().byCode[code]).filter((q): q is Quote => !!q && (toOpen || canCalculate(q)) && matches(q.code, q.name, q.sub, nameOf(q).name, nameOf(q).sub));
  const lira = forTarget && matches(t.lira, 'TL', 'TRY');

  const choose = (code: string | null) => {
    tapFeedback();
    if (toOpen && code) return router.replace({ pathname: '/urun/[code]', params: { code } });
    if (forTarget) calcStore.set({ target: code });
    // The same product on both sides makes no sense: the other side falls back to lira.
    else if (code) calcStore.set({ product: code, target: code === other ? null : target });
    router.back();
  };
  const row = (code: string | null, mark: React.ReactNode, name: string, value: string) => (
    <Tap key={code ?? 'tl'} accessibilityState={{ selected: code === current }} onPress={() => choose(code)} style={{ minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 12, }}>
      {mark}
      <Text w="semibold" style={{ flex: 1 }}>{name}</Text>
      <Text num color={c.muted}>{value}</Text>
      <View style={{ width: 22 }}>{code === current && <Icon name="check" color={c.accent} />}</View>
    </Tap>
  );
  return (
    // The native sheet sizes the list itself: it must be the second child, after one header view.
    <>
      <View collapsable={false} style={{ backgroundColor: c.bg, paddingTop: 10 }}>
        <View style={{ width: 40, height: 5, borderRadius: 5, backgroundColor: c.handle, alignSelf: 'center', marginBottom: 16 }} />
        <Text w="bold" size={22} style={{ paddingHorizontal: 20, marginBottom: 10 }}>{forTarget ? t.pickTarget : toOpen ? t.search : t.pickProduct}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 20, marginBottom: 6, paddingHorizontal: 14, height: 48, borderRadius: 24, backgroundColor: c.soft }}>
          <Icon name="search" size={20} color={c.muted} />
          <TextInput value={find} onChangeText={setFind} placeholder={t.search} placeholderTextColor={c.muted} accessibilityLabel={t.search} autoCorrect={false} autoFocus={toOpen} returnKeyType="search" maxFontSizeMultiplier={1.2} style={{ flex: 1, padding: 0, height: 46, fontFamily: font.regular, fontSize: 16, color: c.ink }} />
          {!!find && (
            <Tap accessibilityLabel={t.clear} hitSlop={12} onPress={() => setFind('')}>
              <Icon name="close" size={18} color={c.muted} />
            </Tap>
          )}
        </View>
      </View>
      <ScrollView nestedScrollEnabled automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: bottom + 20 }}>
        {!lira && !all.length && <Text color={c.muted} style={{ paddingVertical: 24 }}>{t.noMatch}</Text>}
        {lira &&
          row(null, <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#D42B33', alignItems: 'center', justifyContent: 'center' }}><Text w="semibold" color="#ffffff">₺</Text></View>, t.lira, '')}
        {GROUPS.map(g => {
          const items = all.filter(q => q.group === g && !(forTarget && q.code === other));
          if (!items.length) return null;
          return (
            <View key={g}>
              <Text size={14} color={c.muted} style={{ paddingTop: 18, paddingBottom: 8 }}>{t[g]}</Text>
              {items.map(q => row(q.code, <Mark icon={q.icon} size={34} />, nameOf(q).name, fmt(!toOpen && (mode === 'sell') !== forTarget ? q.bid : q.ask, q.decimals, lang)))}
            </View>
          );
        })}
      </ScrollView>
    </>
  );
}
