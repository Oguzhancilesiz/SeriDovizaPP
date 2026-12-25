import { useRouter, useScrollToTop } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, RefreshControl, ScrollView, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AdBanner } from '@/ads/AdBanner';
import { COINS, GROUPS } from '@/data/catalog';
import { configStore } from '@/data/config';
import { refresh } from '@/data/feed';
import { habitsStore, tipDone } from '@/data/habits';
import { ENOUGH, useHistory, withNow } from '@/data/history';
import { prefsStore } from '@/data/prefs';
import { quotesStore } from '@/data/quotes';
import { useStore } from '@/data/store';
import type { GroupKey, Quote } from '@/data/types';
import { thin } from '@/lib/chart';
import { clock, day, fmt, isToday } from '@/lib/format';
import { lang, nameOf, t } from '@/lib/i18n';
import { Chart, Spark } from '@/ui/Chart';
import { Icon } from '@/ui/Icon';
import { Button, Glow, Hero, RoundButton, Skeleton, tapFeedback, Tap, toast, ToastHost } from '@/ui/kit';
import { Coin, Mark } from '@/ui/Mark';
import { pinWithToast } from '@/ui/pin';
import { Rolling, rollingWidth, useMove } from '@/ui/Rolling';
import { Text } from '@/ui/Text';
import { brand, useColors } from '@/ui/theme';

const GAP = 20;
const CHART = 104;
const COL = 84;
const coinCodes = new Set(COINS.flatMap(c => [`YENI ${c.key}`, `ESKI ${c.key}`]));

function useOpen(code: string) {
  const router = useRouter();
  return { onPress: () => router.push({ pathname: '/urun/[code]', params: { code } }), onLongPress: () => pinWithToast(code) };
}

/** Shown only while prices are not live, with the time of the prices on screen. */
function Status() {
  const live = useStore(quotesStore, s => s.live);
  const at = useStore(quotesStore, s => s.pricedAt);
  if (live) return null;
  return (
    <View style={styles.status}>
      {at > 0 && <Icon name="offline" size={16} color={brand.warn} />}
      <Text w="semibold" size={13} color={at ? brand.warn : brand.onHeroMuted} numberOfLines={1}>{at ? t.pricesAt(isToday(at) ? clock(at) : `${day(at, lang)} ${clock(at)}`) : t.connecting}</Text>
    </View>
  );
}

const spoken = (q: Quote) => `${nameOf(q).name}, ${t.buy} ${fmt(q.bid, q.decimals, lang)}, ${t.sell} ${fmt(q.ask, q.decimals, lang)}`;

const Flag = memo(function Flag({ code, on, onPick }: { code: string; on: boolean; onPick: (code: string) => void }) {
  const icon = useStore(quotesStore, s => s.byCode[code]?.icon);
  const q = quotesStore.get().byCode[code];
  const grow = useAnimatedStyle(() => ({ transform: [{ scale: withSpring(on ? 1 : 0.82, { damping: 16, stiffness: 260 }) }] }));
  if (!icon || !q) return null;
  return (
    <Tap accessibilityLabel={nameOf(q).name} accessibilityState={{ selected: on }} onPress={() => onPick(code)} onLongPress={() => pinWithToast(code)}>
      <Animated.View style={[styles.flag, { borderColor: on ? brand.gold : 'transparent', opacity: on ? 1 : 0.65 }, grow]}>
        <Mark icon={icon} size={56} />
      </Animated.View>
    </Tap>
  );
});

function BigPrice({ value, label, text, size, color }: { value: number; label: string; text: string; size: number; color: string }) {
  const move = useMove(value);
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Text size={15} color={brand.onHeroMuted}>{label}</Text>
        {!!move && <Icon name={move > 0 ? 'caretUp' : 'caretDown'} size={11} color={move > 0 ? brand.live : '#FF7F7F'} fill={move > 0 ? brand.live : '#FF7F7F'} />}
      </View>
      <View style={{ height: 74, justifyContent: 'center' }}>
        <Rolling text={text} size={size} color={color} move={move} w="semibold" />
      </View>
    </View>
  );
}

/** The chosen product: both prices in large digits over its week. */
function Focus({ code, width }: { code: string; width: number }) {
  const q = useStore(quotesStore, s => s.byCode[code]);
  const { onPress } = useOpen(code);
  const history = useHistory(q?.symbol, 'week', true);
  const points = useMemo(() => (Array.isArray(history) && history.length >= ENOUGH ? thin(history, 60) : null), [history]);
  if (!q) return null;
  const bid = fmt(q.bid, q.decimals, lang), ask = fmt(q.ask, q.decimals, lang);
  const room = (width - 2 * GAP - 16) / 2;
  const size = Math.floor(Math.min(58, room / Math.max(rollingWidth(bid, 1), rollingWidth(ask, 1))));
  return (
    <Tap onPress={onPress} accessibilityLabel={spoken(q)}>
      <View key={code} style={styles.big}>
        <BigPrice value={q.bid} label={t.buy} text={bid} size={size} color={brand.onHero} />
        <BigPrice value={q.ask} label={t.sell} text={ask} size={size} color={brand.gold} />
      </View>
      <View style={{ height: points || history === undefined ? CHART : 18 }}>
        {points && <Chart key={code} points={withNow(points, q.ask, points[points.length - 1]!.at + 1)} width={width} height={CHART} color={brand.gold} />}
      </View>
    </Tap>
  );
}

const Row = memo(function Row({ code, sub }: { code: string; sub: boolean }) {
  const c = useColors();
  const q = useStore(quotesStore, s => s.byCode[code]);
  if (!q) return null;
  return <PricedRow q={q} sub={sub} c={c} />;
});

function PricedRow({ q, sub, c }: { q: Quote; sub: boolean; c: ReturnType<typeof useColors> }) {
  const open = useOpen(q.code);
  const move = useMove(q.ask + q.bid);
  const n = nameOf(q);
  return (
    <Tap {...open} accessibilityLabel={spoken(q)} style={styles.row}>
      <Glow move={move} />
      <Mark icon={q.icon} size={38} />
      <View style={{ flex: 1 }}>
        <Text w="semibold" numberOfLines={2}>{n.name}</Text>
        {sub && !!n.sub && <Text size={13} color={c.muted} numberOfLines={1}>{n.sub}</Text>}
      </View>
      <Spark symbol={q.symbol} />
      <View style={{ minWidth: 100, alignItems: 'flex-end' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          {!!move && <Icon name={move > 0 ? 'caretUp' : 'caretDown'} size={11} color={move > 0 ? c.up : c.down} fill={move > 0 ? c.up : c.down} />}
          <Rolling text={fmt(q.ask, q.decimals, lang)} size={18} color={move ? (move > 0 ? c.up : c.down) : c.ink} move={move} />
        </View>
        <Text size={13} num color={c.muted} numberOfLines={1}>{`${t.buy} ${fmt(q.bid, q.decimals, lang)}`}</Text>
      </View>
    </Tap>
  );
}

function CoinPrice({ q }: { q: Quote }) {
  const c = useColors();
  const move = useMove(q.ask + q.bid);
  const ink = move ? (move > 0 ? c.up : c.down) : undefined;
  return (
    <>
      <Glow move={move} />
      <View style={styles.coinCol}><Rolling text={fmt(q.bid, q.decimals, lang)} size={16} color={ink ?? c.muted} move={move} w="semibold" /></View>
      <View style={styles.coinCol}><Rolling text={fmt(q.ask, q.decimals, lang)} size={17} color={ink ?? c.ink} move={move} /></View>
    </>
  );
}

function CoinLine({ code, label }: { code: string; label: string }) {
  const c = useColors();
  const q = useStore(quotesStore, s => s.byCode[code]);
  const open = useOpen(code);
  if (!q) return null;
  return (
    <Tap {...open} accessibilityLabel={spoken(q)} hitSlop={{ left: 78 }} style={styles.coinLine}>
      <Text size={15} color={c.muted} style={{ flex: 1 }}>{label}</Text>
      <CoinPrice q={q} />
    </Tap>
  );
}

function CoinBlock({ coin, codes }: { coin: (typeof COINS)[number]; codes: string[] }) {
  const [fresh, old] = [`YENI ${coin.key}`, `ESKI ${coin.key}`];
  if (!codes.includes(fresh) && !codes.includes(old)) return null;
  return (
    <View style={styles.coin}>
      <View style={{ width: 44, alignItems: 'center' }}>
        <Coin size={coin.size} />
      </View>
      <View style={{ flex: 1 }}>
        <Text w="bold">{coin[lang]}</Text>
        <CoinLine code={fresh} label={t.newCoin} />
        <CoinLine code={old} label={t.oldCoin} />
      </View>
    </View>
  );
}

function Loading() {
  return (
    <View accessibilityLabel={t.connecting}>
      {[90, 120, 80, 100, 110].map((w, i) => (
        <View key={i} style={styles.row}>
          <Skeleton round width={38} height={38} />
          <Skeleton width={w} height={16} />
          <View style={{ flex: 1 }} />
          <Skeleton width={70} height={18} />
        </View>
      ))}
    </View>
  );
}

export default function Rates() {
  const c = useColors();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const codes = useStore(quotesStore, s => s.codes);
  const failed = useStore(quotesStore, s => s.failed);
  const live = useStore(quotesStore, s => s.live);
  const mine = useStore(prefsStore, s => s.pinned);
  const shopBoard = useStore(configStore, s => s.pinned);
  const notice = useStore(configStore, s => (lang === 'en' && s.noticeEn) || s.notice);
  const tip = useStore(habitsStore, s => s.loaded && !s.tipSeen);
  const [group, setGroup] = useState<GroupKey>('doviz');
  const [chosen, setChosen] = useState<string | null>(null);
  const [pulling, setPulling] = useState(false);
  const [late, setLate] = useState(false);
  const list = useRef<ScrollViewInstance>(null);
  const stuckAt = useRef(0);
  const scrollY = useRef(0);
  useScrollToTop(list as unknown as Parameters<typeof useScrollToTop>[0]);

  const has = codes.length > 0;
  // Pinned products first, then the other currencies.
  const strip = useMemo(() => {
    const pinned = (mine ?? shopBoard).filter(code => codes.includes(code));
    const rest = codes.filter(code => quotesStore.get().byCode[code]?.group === 'doviz' && !pinned.includes(code));
    return { codes: [...pinned, ...rest], pinned: pinned.length };
  }, [mine, shopBoard, codes]);
  const focus = chosen && strip.codes.includes(chosen) ? chosen : strip.codes[0];
  // Resolved once per product list; prices are read by the rows themselves.
  const inGroup = useMemo(() => codes.filter(code => quotesStore.get().byCode[code]?.group === group), [codes, group]);
  const coins = group === 'sarrafiye';
  const rows = inGroup.filter(code => code !== focus && !(coins && coinCodes.has(code)));

  const wasLate = useRef(false);
  useEffect(() => {
    if (late) wasLate.current = true;
    else if (live && wasLate.current) {
      wasLate.current = false;
      toast(t.connected);
    }
  }, [late, live]);

  // A short reconnect after opening the app should not flash the "no connection" note.
  useEffect(() => {
    if (live || !has) return;
    const timer = setTimeout(() => setLate(true), 4000);
    return () => {
      clearTimeout(timer);
      setLate(false);
    };
  }, [live, has]);

  const pull = useCallback(async () => {
    setPulling(true);
    tapFeedback();
    await refresh();
    setPulling(false);
  }, []);

  const pick = (g: GroupKey) => {
    tapFeedback();
    setGroup(g);
    // Keep the chips in place and start the new list from its first row.
    if (scrollY.current > stuckAt.current) list.current?.scrollTo({ y: stuckAt.current, animated: false });
  };
  const show = useCallback((code: string) => {
    tapFeedback();
    setChosen(code);
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={[styles.header, { paddingTop: top + 8, backgroundColor: c.hero }]}>
        <Image source={require('../../assets/images/emblem.png')} style={{ width: 47, height: 44 }} accessible={false} />
        <Image source={require('../../assets/images/wordmark.png')} style={{ width: 121, height: 33 }} accessibilityLabel="Seri Döviz" />
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <Status />
        </View>
        <RoundButton icon="search" label={t.search} onPress={() => router.push({ pathname: '/sec', params: { side: 'open' } })} />
      </View>
      <View style={{ flex: 1 }}>
        {/* The dark top continues above the content while it is pulled down. Behind the list, so that it does not cover the refresh sign. */}
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '60%', backgroundColor: c.hero }} />
        <ScrollView
          ref={list}
          stickyHeaderIndices={[1]}
          onScroll={e => (scrollY.current = e.nativeEvent.contentOffset.y)}
          scrollEventThrottle={32}
          refreshControl={<RefreshControl refreshing={pulling} onRefresh={pull} tintColor={brand.gold} colors={['#08131A']} progressBackgroundColor={brand.gold} />}
          contentContainerStyle={{ paddingBottom: 28 }}>
          <View onLayout={e => (stuckAt.current = e.nativeEvent.layout.height)}>
            <Hero>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
                {has
                  ? strip.codes.map(code => <Flag key={code} code={code} on={code === focus} onPick={show} />)
                  : [0, 1, 2, 3, 4].map(i => <View key={i} style={styles.flag}><Skeleton hero round width={50} height={50} /></View>)}
                {strip.pinned > 1 && (
                  <Tap accessibilityLabel={`${t.pinned}, ${t.arrange}`} onPress={() => router.push('/sirala')} style={styles.sort}>
                    <Icon name="sort" size={21} color={brand.onHeroMuted} />
                  </Tap>
                )}
              </ScrollView>
              {focus ? (
                <Focus code={focus} width={width} />
              ) : (
                <View style={[styles.big, { height: 98 + CHART }]}>
                  <Skeleton hero width={140} height={54} />
                  <Skeleton hero width={140} height={54} />
                </View>
              )}
            </Hero>
          </View>

          <View style={{ backgroundColor: c.hero2 }}>
            <View style={[styles.sheet, { backgroundColor: c.bg }]}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                {GROUPS.map(g => {
                  const on = g === group;
                  return (
                    <Tap key={g} onPress={() => pick(g)} accessibilityState={{ selected: on }} style={[styles.chip, on && { backgroundColor: c.soft }]}>
                      <Text w="semibold" size={15} color={on ? c.ink : c.muted}>{t[g]}</Text>
                    </Tap>
                  );
                })}
              </ScrollView>
            </View>
          </View>

          <View style={{ backgroundColor: c.bg }}>
            {late && has && (
              <View style={[styles.banner, { backgroundColor: c.soft }]}>
                <Icon name="offline" color={c.muted} />
                <Text size={14} style={{ flex: 1 }}>{t.offline}</Text>
              </View>
            )}
            {!!notice && (
              <View style={[styles.banner, { backgroundColor: c.soft }]}>
                <Icon name="info" color={c.accent} />
                <Text size={14} style={{ flex: 1 }}>{notice}</Text>
              </View>
            )}
            {has && tip && (
              <View style={[styles.banner, { backgroundColor: c.soft }]}>
                <Icon name="push" color={c.accent} />
                <Text size={14} style={{ flex: 1 }}>{t.tip}</Text>
                <Tap hitSlop={14} onPress={tipDone}>
                  <Text w="bold" size={14} color={c.accent}>{t.gotIt}</Text>
                </Tap>
              </View>
            )}
            {!has && !failed && <Loading />}
            {!has && failed && (
              <View style={{ padding: GAP, paddingTop: 28, gap: 8 }}>
                <Text w="bold" size={21}>{t.failedTitle}</Text>
                <Text color={c.muted} style={{ marginBottom: 14 }}>{t.failedText}</Text>
                <Button label={t.retry} onPress={pull} />
              </View>
            )}
            {has && !inGroup.length && <Text color={c.muted} style={{ padding: GAP, paddingTop: 28 }}>{t.groupEmpty}</Text>}
            {coins && inGroup.length > 0 && (
              <View style={styles.coinHead}>
                <Text size={13} color={c.muted} style={styles.coinHeadCol}>{t.buy}</Text>
                <Text size={13} color={c.muted} style={styles.coinHeadCol}>{t.sell}</Text>
              </View>
            )}
            {coins && COINS.map(coin => <CoinBlock key={coin.key} coin={coin} codes={inGroup} />)}
            {rows.map(code => <Row key={code} code={code} sub={group !== 'doviz'} />)}
          </View>
        </ScrollView>
        <ToastHost bottom={20} />
      </View>
      <AdBanner />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: GAP, paddingBottom: 10 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  strip: { paddingHorizontal: GAP - 6, paddingTop: 2, gap: 2, alignItems: 'center' },
  flag: { width: 68, height: 68, borderRadius: 34, borderWidth: 2.5, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  sort: { width: 48, height: 48, marginHorizontal: 8, borderRadius: 24, backgroundColor: brand.onHeroSoft, alignItems: 'center', justifyContent: 'center' },
  big: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: GAP, paddingTop: 14 },
  sheet: { borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingTop: 12, paddingBottom: 4 },
  chips: { paddingHorizontal: 12, gap: 2 },
  chip: { paddingHorizontal: 14, minHeight: 44, justifyContent: 'center', borderRadius: 22 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66, paddingHorizontal: GAP },
  coinHead: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: GAP, paddingTop: 4 },
  coinHeadCol: { width: COL, textAlign: 'right' },
  coin: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: GAP, paddingVertical: 10 },
  coinLine: { flexDirection: 'row', alignItems: 'center', minHeight: 36, marginRight: -GAP, paddingRight: GAP },
  coinCol: { width: COL, alignItems: 'flex-end' },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 13, marginHorizontal: GAP, marginVertical: 6 },
});
