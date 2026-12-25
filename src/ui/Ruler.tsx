import { useEffect, useMemo, useRef } from 'react';
import { FlatList, StyleSheet, useWindowDimensions, View, type FlatListInstance } from 'react-native';

import { rulerOf } from '@/data/calc';
import { fmt } from '@/lib/format';
import { lang, t } from '@/lib/i18n';

import { tapFeedback } from './kit';
import { Text } from './Text';
import { useColors } from './theme';

const GAP = 14, EACH = 5;

/** Slide to choose an amount. Follows the keypad when the amount is typed instead. */
export function Ruler({ amount, group, onChange }: { amount: number; group: Parameters<typeof rulerOf>[0]; onChange: (n: number) => void }) {
  const c = useColors();
  const { width } = useWindowDimensions();
  const { step, max } = rulerOf(group);
  const list = useRef<FlatListInstance>(null);
  const byHand = useRef(false);
  const told = useRef(-1);
  // Only where the ruler starts: a new offset on every step would stop the finger's own movement.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const start = useMemo(() => ({ x: Math.min(amount, max) / step * GAP, y: 0 }), [step, max]);
  useEffect(() => {
    if (told.current === amount) return;
    byHand.current = false;
    told.current = amount;
    list.current?.scrollToOffset({ offset: Math.min(amount / step, max / step) * GAP, animated: true });
  }, [amount, step, max, width]);
  const read = (x: number) => {
    if (!byHand.current) return;
    const n = Math.max(0, Math.min(max, Math.round(x / GAP) * step));
    if (n === told.current) return;
    told.current = n;
    if (n % (step * EACH) === 0) tapFeedback();
    onChange(n);
  };
  const groups = Array.from({ length: max / step / EACH + 1 }, (_, i) => i * step * EACH);
  return (
    <View style={{ height: 66 }} accessible accessibilityRole="adjustable" accessibilityLabel={t.amount} accessibilityValue={{ text: String(amount) }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={e => onChange(Math.max(0, Math.min(max, amount + (e.nativeEvent.actionName === 'increment' ? step : -step))))}>
      <FlatList
        ref={list}
        key={`${step}|${max}`}
        horizontal
        data={groups}
        keyExtractor={String}
        // The list does not know where it starts, so it must draw everything up to there, or the ruler is blank under the needle.
        initialNumToRender={Math.ceil(start.x / (GAP * EACH)) + 8}
        windowSize={5}
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={GAP}
        scrollEventThrottle={16}
        contentOffset={start}
        contentContainerStyle={{ paddingLeft: width / 2 - 1.25, paddingRight: width / 2 }}
        getItemLayout={(_, index) => ({ length: GAP * EACH, offset: GAP * EACH * index, index })}
        onScrollBeginDrag={() => (byHand.current = true)}
        onScroll={e => read(e.nativeEvent.contentOffset.x)}
        renderItem={({ item }) => (
          <View style={{ width: item === max ? 2.5 : GAP * EACH }}>
            <View style={styles.ticks}>
              {(item === max ? [0] : [0, 1, 2, 3, 4]).map(i => (
                <View key={i} style={{ width: 2.5, height: i ? 15 : 25, marginRight: GAP - 2.5, borderRadius: 2, backgroundColor: c.muted, opacity: i ? 0.4 : 0.8 }} />
              ))}
            </View>
            <Text w="semibold" size={14} num maxFontSizeMultiplier={1.1} style={styles.label}>{fmt(item, 0, lang)}</Text>
          </View>
        )}
      />
      <View style={[styles.needle, { backgroundColor: c.accent, left: width / 2 - 2 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  ticks: { height: 40, flexDirection: 'row', alignItems: 'center' },
  label: { position: 'absolute', top: 43, left: -34, width: 70, textAlign: 'center' },
  needle: { position: 'absolute', top: 1, width: 4, height: 38, borderRadius: 2, pointerEvents: 'none' },
});
