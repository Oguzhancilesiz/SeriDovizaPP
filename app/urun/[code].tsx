import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { adBreak } from '@/ads/admob';
import { calcStore, canCalculate, rulerOf } from '@/data/calc';
import { configStore } from '@/data/config';
import { ENOUGH, useHistory, withNow, type Point, type Range } from '@/data/history';
import { prefsStore } from '@/data/prefs';
import { quotesStore } from '@/data/quotes';
import { useStore } from '@/data/store';
import type { Quote } from '@/data/types';
import { place } from '@/lib/chart';
import { clock, day, fmt, weekdayOf } from '@/lib/format';
import { lang, nameOf, t } from '@/lib/i18n';
import { Chart } from '@/ui/Chart';
import { Button, Hero, RoundButton, Segments, ToastHost } from '@/ui/kit';
import { pinWithToast } from '@/ui/pin';
import { Rolling, rollingWidth, useMove } from '@/ui/Rolling';
import { Text } from '@/ui/Text';
import { brand, useColors } from '@/ui/theme';

const NONE: never[] = [];
const MAX = 56;

/** Every nth real price, so that a long series draws calmly and the finger still reads prices that existed. */
const sample = (points: Point[]) => {
  const step = Math.ceil(points.length / MAX);
  return points.filter((_, i) => (points.length - 1 - i) % step === 0);
};

export default function Product() {
  const c = useColors();
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const { code } = useLocalSearchParams<{ code: string }>();
  const q = useStore(quotesStore, s => s.byCode[code]);
  const mine = useStore(prefsStore, s => s.pinned);
  const shopBoard = useStore(configStore, s => s.pinned);
  const [range, setRange] = useState<Range>(rangeStore.get('last') ?? 'week');
  // Closing this page is the app's natural pause; going on to the calculator is not.
  const busy = useRef(false);
  useEffect(
    () => () => {
      if (!busy.current) adBreak();
    },
    [],
  );
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Hero style={[styles.hero, { paddingTop: top + 6 }]}>
        <View style={styles.head}>
          <RoundButton icon="left" label={t.back} onPress={close} />
          <Text w="semibold" size={18} color={brand.onHero} numberOfLines={1} accessibilityRole="header" style={{ flex: 1, textAlign: 'center' }}>{q ? nameOf(q).name : ''}</Text>
          <RoundButton icon="push" label={(mine ?? shopBoard).includes(code) ? t.unpin : t.pin} on={(mine ?? shopBoard).includes(code)} onPress={() => pinWithToast(code)} />
        </View>
        {q ? <Prices q={q} range={range} onRange={r => { rangeStore.set('last', r); setRange(r); }} /> : <Text color={brand.onHeroMuted} style={{ padding: 22 }}>{t.priceMissing}</Text>}
      </Hero>
      {q && <Between q={q} range={range} />}
      {q && <Bottom q={q} onCalculate={() => (busy.current = true)} pad={Math.max(bottom, 16)} />}
      <ToastHost bottom={bottom + 96} />
    </View>
  );
}

const rangeStore = new Map<string, Range>();

function Prices({ q, range, onRange }: { q: Quote; range: Range; onRange: (r: Range) => void }) {
  const at = useStore(quotesStore, s => s.pricedAt);
  const history = useHistory(q.symbol, range, true);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [touch, setTouch] = useState<number | null>(null);
  const move = useMove(q.ask);
  const enough = Array.isArray(history) && history.length >= ENOUGH;
  const points = useMemo(() => (enough ? withNow(sample(history as Point[]), q.ask, at) : NONE), [enough, history, q.ask, at]);
  const near = useMemo(() => {
    if (touch === null || !points.length) return undefined;
    const xs = place(points, box.width, box.height, 0);
    return xs.reduce((best, p, i) => (Math.abs(p[0] - touch) < Math.abs(xs[best]![0] - touch) ? i : best), 0);
  }, [touch, points, box]);
  const text = (v: number) => fmt(v, q.decimals, lang);
  const seen = near === undefined ? undefined : points[near];
  const big = text(seen ? seen.ask : q.ask);
  const size = Math.floor(Math.min(84, (box.width - 48) / rollingWidth(big, 1)));

  return (
    <>
      <View style={{ paddingHorizontal: 22, paddingTop: 18 }}>
        <Text size={15} color={brand.onHeroMuted}>
          {seen ? `${range === 'week' ? `${weekdayOf(seen.at, lang)} ${clock(seen.at)}` : day(seen.at, lang)}, ${t.sell.toLocaleLowerCase(lang)}` : t.sell}
        </Text>
        <View style={{ height: 106, justifyContent: 'center' }} accessible accessibilityLabel={`${t.sell} ${big}`}>
          {box.width > 0 && <Rolling text={big} size={size} color={brand.onHero} move={seen ? 0 : move} w="semibold" />}
        </View>
        <Text w="semibold" size={17} num color={brand.gold}>{seen ? t.now(text(q.ask)) : `${t.buy} ${text(q.bid)}`}</Text>
      </View>
      <View
        style={{ flex: 1, minHeight: 120, marginTop: 14, justifyContent: 'center' }}
        onLayout={e => setBox({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
        onStartShouldSetResponder={() => enough}
        onMoveShouldSetResponder={() => enough}
        onResponderTerminationRequest={() => false}
        onResponderGrant={e => setTouch(e.nativeEvent.pageX)}
        onResponderMove={e => setTouch(e.nativeEvent.pageX)}
        onResponderRelease={() => setTouch(null)}
        onResponderTerminate={() => setTouch(null)}>
        <View style={{ pointerEvents: 'none' }}>
          {history === undefined ? (
            <ActivityIndicator color={brand.gold} />
          ) : enough ? (
            box.width > 0 && <Chart key={range} points={points} width={box.width} height={box.height} color={brand.gold} at={near} strokeWidth={3} />
          ) : (
            <Text color={brand.onHeroMuted} style={{ textAlign: 'center', paddingHorizontal: 32 }}>{history === 'failed' ? t.historyFailed : t.historySoon}</Text>
          )}
        </View>
      </View>
      <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 26 }}>
        <Segments
          items={[{ key: 'week', label: t.week }, { key: 'month', label: t.month }, { key: 'year', label: t.year }]}
          value={range}
          onChange={r => {
            setTouch(null);
            onRange(r);
          }}
        />
      </View>
    </>
  );
}

/** Where today's price stands between the lowest and highest of the chosen time. */
function Between({ q, range }: { q: Quote; range: Range }) {
  const c = useColors();
  const history = useHistory(q.symbol, range, true);
  const ends = useMemo(() => {
    if (!Array.isArray(history) || history.length < ENOUGH) return null;
    const v = [...history.map(p => p.ask), q.ask];
    return [Math.min(...v), Math.max(...v)] as const;
  }, [history, q.ask]);
  if (!ends) return <View style={{ height: 12 }} />;
  const [lo, hi] = ends;
  const text = (v: number) => fmt(v, q.decimals, lang);
  return (
    <View style={styles.between} accessible accessibilityLabel={`${t.lowest} ${text(lo)}, ${t.highest} ${text(hi)}`}>
      <View>
        <Text size={13} color={c.muted}>{t.lowest}</Text>
        <Text w="bold" size={18} num>{text(lo)}</Text>
      </View>
      <View style={[styles.track, { backgroundColor: c.soft }]}>
        <View style={[styles.knob, { left: `${hi > lo ? ((q.ask - lo) / (hi - lo)) * 100 : 50}%`, backgroundColor: c.accent, borderColor: c.bg }]} />
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text size={13} color={c.muted}>{t.highest}</Text>
        <Text w="bold" size={18} num>{text(hi)}</Text>
      </View>
    </View>
  );
}

function Bottom({ q, onCalculate, pad }: { q: Quote; onCalculate: () => void; pad: number }) {
  const router = useRouter();
  const at = useStore(quotesStore, s => s.pricedAt);
  const share = () => Share.share({ message: t.shareText(nameOf(q).name, fmt(q.bid, q.decimals, lang), fmt(q.ask, q.decimals, lang), `${day(at, lang)} ${clock(at)}`, encodeURIComponent(q.code)) }).catch(() => {});
  const calculate = () => {
    onCalculate();
    const { target } = calcStore.get();
    calcStore.set({ product: q.code, target: target === q.code ? null : target, raw: String(rulerOf(q.group).step * (q.group === 'doviz' ? 10 : 1)) });
    router.dismissTo('/hesapla');
  };
  return (
    <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 16, paddingBottom: pad }}>
      {canCalculate(q) && <Button label={t.calculate} onPress={calculate} style={{ flex: 1 }} />}
      <Button soft compact={canCalculate(q)} icon="share" label={t.share} onPress={share} style={canCalculate(q) ? undefined : { flex: 1 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { flex: 1, borderBottomLeftRadius: 36, borderBottomRightRadius: 36, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 },
  between: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingTop: 20, paddingHorizontal: 22 },
  track: { flex: 1, height: 6, borderRadius: 3 },
  knob: { position: 'absolute', top: -5, marginLeft: -8, width: 16, height: 16, borderRadius: 8, borderWidth: 3 },
});
