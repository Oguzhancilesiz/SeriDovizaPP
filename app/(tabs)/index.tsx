import { useRouter, useScrollToTop } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Dimensions, Image, RefreshControl, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AdBanner } from '@/ads/AdBanner';
import { COINS, GROUPS } from '@/data/catalog';
import { configStore } from '@/data/config';
import { refresh } from '@/data/feed';
import { habitsStore, tipDone } from '@/data/habits';
import { prefsStore } from '@/data/prefs';
import { quotesStore } from '@/data/quotes';
import { useStore } from '@/data/store';
import type { GroupKey, Quote } from '@/data/types';
import { clock, day, fmt, isToday } from '@/lib/format';
import { lang, nameOf, t } from '@/lib/i18n';
import { Icon } from '@/ui/Icon';
import { Button, Guilloche, Price, Skeleton, tapFeedback, Tap, toast, ToastHost } from '@/ui/kit';
import { Coin, Mark } from '@/ui/Mark';
import { pinWithToast } from '@/ui/pin';
import { Text } from '@/ui/Text';
import { brand, useColors } from '@/ui/theme';

/** Price columns get narrower on small phones (iPhone SE in zoomed view). */
const narrow = Dimensions.get('window').width < 350;
const COL = narrow ? 72 : 86;
const BOARD_COL = narrow ? 74 : 92;
const coinCodes = new Set(COINS.flatMap(c => [`YENI ${c.key}`, `ESKI ${c.key}`]));

function useOpen(code: string) {
  const router = useRouter();
  return { onPress: () => router.push({ pathname: '/urun/[code]', params: { code } }), onLongPress: () => pinWithToast(code) };
}

function Status() {
  const live = useStore(quotesStore, s => s.live);
  const at = useStore(quotesStore, s => s.pricedAt);
  if (live)
    return (
      <View style={styles.status}>
        <View style={styles.halo}>
          <View style={styles.dot} />
        </View>
        <Text w="semibold" size={15} color={brand.onGreen}>{t.live}</Text>
      </View>
    );
  return (
    <View style={styles.status}>
      {at > 0 && <Icon name="offline" size={18} color={brand.warn} />}
      <Text w="semibold" size={15} color={at ? brand.warn : brand.onGreenMuted}>{at ? t.pricesAt(isToday(at) ? clock(at) : `${day(at, lang)} ${clock(at)}`) : t.connecting}</Text>
    </View>
  );
}

const spoken = (q: Quote) => `${nameOf(q).name}, ${t.buy} ${fmt(q.bid, q.decimals, lang)}, ${t.sell} ${fmt(q.ask, q.decimals, lang)}`;

const BoardRow = memo(function BoardRow({ code, first }: { code: string; first: boolean }) {
  const q = useStore(quotesStore, s => s.byCode[code]);
  const { onPress } = useOpen(code);
  const held = useRef(false);
  if (!q) return null;
  // Unpinning removes this row. Done when the finger lifts: a row removed while still touched swallows the next tap.
  const hold = () => {
    held.current = true;
    tapFeedback();
  };
  const release = () => {
    if (held.current) pinWithToast(code, false);
    held.current = false;
  };
  return (
    <Tap onPress={onPress} onLongPress={hold} onPressOut={release} accessibilityLabel={spoken(q)} style={[styles.boardRow, !first && styles.boardLine]}>
      <Mark icon={q.icon} size={30} />
      <Text w="semibold" color={brand.onGreen} style={{ flex: 1 }} numberOfLines={2}>{nameOf(q).name}</Text>
      <Price value={q.bid} text={fmt(q.bid, q.decimals, lang)} color={brand.onGreen} size={narrow ? 17 : 21} width={BOARD_COL} green />
      <Price value={q.ask} text={fmt(q.ask, q.decimals, lang)} color={brand.gold} size={narrow ? 17 : 21} width={BOARD_COL} green />
    </Tap>
  );
});

const Row = memo(function Row({ code }: { code: string }) {
  const c = useColors();
  const q = useStore(quotesStore, s => s.byCode[code]);
  const open = useOpen(code);
  if (!q) return null;
  const n = nameOf(q);
  return (
    <Tap {...open} accessibilityLabel={spoken(q)} style={[styles.row, { borderColor: c.line }]}>
      <Mark icon={q.icon} />
      <View style={{ flex: 1, marginLeft: 3 }}>
        <Text w="semibold" numberOfLines={2}>{n.name}</Text>
        {!!n.sub && <Text size={13.5} color={c.muted} numberOfLines={1}>{n.sub}</Text>}
      </View>
      <Price value={q.bid} text={fmt(q.bid, q.decimals, lang)} color={c.ink} size={narrow ? 16 : 18} width={COL} />
      <Price value={q.ask} text={fmt(q.ask, q.decimals, lang)} color={c.sell} size={narrow ? 16 : 18} width={COL} />
    </Tap>
  );
});

function CoinLine({ code, label }: { code: string; label: string }) {
  const c = useColors();
  const q = useStore(quotesStore, s => s.byCode[code]);
  const open = useOpen(code);
  if (!q) return null;
  return (
    <Tap {...open} accessibilityLabel={spoken(q)} hitSlop={{ left: 58 }} style={styles.coinLine}>
      <Text size={15} color={c.muted} style={{ flex: 1 }}>{label}</Text>
      <Price value={q.bid} text={fmt(q.bid, q.decimals, lang)} color={c.ink} size={narrow ? 16 : 18} width={COL} />
      <Price value={q.ask} text={fmt(q.ask, q.decimals, lang)} color={c.sell} size={narrow ? 16 : 18} width={COL} />
    </Tap>
  );
}

function CoinBlock({ coin, codes }: { coin: (typeof COINS)[number]; codes: string[] }) {
  const c = useColors();
  const [fresh, old] = [`YENI ${coin.key}`, `ESKI ${coin.key}`];
  if (!codes.includes(fresh) && !codes.includes(old)) return null;
  return (
    <View style={[styles.coin, { borderColor: c.line }]}>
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
  const c = useColors();
  return (
    <View accessibilityLabel={t.connecting}>
      {[150, 110, 130, 100, 160, 120, 140].map((w, i) => (
        <View key={i} style={[styles.row, { borderColor: c.line }]}>
          <Skeleton width={36} height={36} />
          <Skeleton width={w * 0.7} height={16} />
          <View style={{ flex: 1 }} />
          <Skeleton width={58} height={16} />
          <Skeleton width={58} height={16} />
        </View>
      ))}
    </View>
  );
}

export default function Rates() {
  const c = useColors();
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  const codes = useStore(quotesStore, s => s.codes);
  const failed = useStore(quotesStore, s => s.failed);
  const live = useStore(quotesStore, s => s.live);
  const mine = useStore(prefsStore, s => s.pinned);
  const shopBoard = useStore(configStore, s => s.pinned);
  const notice = useStore(configStore, s => (lang === 'en' && s.noticeEn) || s.notice);
  const tip = useStore(habitsStore, s => s.loaded && !s.tipSeen);
  const [group, setGroup] = useState<GroupKey>('doviz');
  const [pulling, setPulling] = useState(false);
  const [late, setLate] = useState(false);
  const list = useRef<ScrollViewInstance>(null);
  const stuckAt = useRef(0);
  const scrollY = useRef(0);
  useScrollToTop(list as unknown as Parameters<typeof useScrollToTop>[0]);

  const has = codes.length > 0;
  const pinned = useMemo(() => (mine ?? shopBoard).filter(code => codes.includes(code)), [mine, shopBoard, codes]);
  // Resolved once per product list; prices are read by the rows themselves.
  const inGroup = useMemo(() => codes.filter(code => quotesStore.get().byCode[code]?.group === group), [codes, group]);
  const coins = group === 'sarrafiye';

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

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={[styles.header, { paddingTop: top + 8 }]}>
        <Guilloche x={80} y={-85} />
        <Image source={require('../../assets/images/emblem.png')} style={{ width: 43, height: 40 }} accessible={false} />
        <Image source={require('../../assets/images/wordmark.png')} style={{ width: 99, height: 27 }} accessibilityLabel="Seri Döviz" />
        <View style={{ flex: 1 }} />
        <Status />
      </View>
      <View style={{ flex: 1 }}>
      <ScrollView
        ref={list}
        stickyHeaderIndices={[2]}
        onScroll={e => (scrollY.current = e.nativeEvent.contentOffset.y)}
        scrollEventThrottle={32}
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={pull} tintColor={brand.gold} colors={[brand.green]} progressBackgroundColor="#ffffff" />}
        contentContainerStyle={{ paddingBottom: 28 }}>
        <View style={{ backgroundColor: brand.green }}>
          {/* Green continues above the list while it is pulled down */}
          <View style={{ position: 'absolute', left: 0, right: 0, top: -600, height: 600, backgroundColor: brand.green }} />
          {(pinned.length > 0 || !has) && (
            <>
              <Guilloche x={80} y={-85 - top - 60} />
              <View style={styles.boardHead}>
                <Tap disabled={!pinned.length} accessibilityLabel={`${t.pinned}, ${t.arrange}`} hitSlop={{ top: 14, bottom: 8 }} onPress={() => router.push('/sirala')} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text size={14} color="#a9beb6" numberOfLines={1} adjustsFontSizeToFit style={{ flexShrink: 1 }}>{t.pinned}</Text>
                  {pinned.length > 0 && <Icon name="sort" size={16} color="#a9beb6" />}
                </Tap>
                <Text size={14} color="#a9beb6" style={{ width: BOARD_COL, textAlign: 'right' }}>{t.buy}</Text>
                <Text size={14} color="#a9beb6" style={{ width: BOARD_COL, textAlign: 'right' }}>{t.sell}</Text>
              </View>
              <View style={styles.board}>
                {has
                  ? pinned.map((code, i) => <BoardRow key={code} code={code} first={!i} />)
                  : [0, 1, 2].map(i => (
                      <View key={i} style={[styles.boardRow, i > 0 && styles.boardLine]}>
                        <Skeleton green width={30} height={30} />
                        <Skeleton green width={70} height={16} />
                        <View style={{ flex: 1 }} />
                        <Skeleton green width={62} height={18} />
                        <Skeleton green width={62} height={18} />
                      </View>
                    ))}
              </View>
            </>
          )}
        </View>

        <View style={{ backgroundColor: c.bg, paddingHorizontal: 18 }} onLayout={e => (stuckAt.current = e.nativeEvent.layout.y + e.nativeEvent.layout.height)}>
          {late && has && (
            <View style={[styles.banner, { backgroundColor: c.bannerBg }]}>
              <Icon name="offline" color={c.bannerInk} />
              <Text size={15} color={c.bannerInk} style={{ flex: 1 }}>{t.offline}</Text>
            </View>
          )}
        </View>

        <View style={{ backgroundColor: c.bg }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {GROUPS.map(g => {
              const on = g === group;
              return (
                <Tap key={g} onPress={() => pick(g)} accessibilityState={{ selected: on }} style={[styles.chip, on && { backgroundColor: c.chip }]}>
                  <Text w="semibold" size={15} color={on ? c.onChip : c.muted}>{t[g]}</Text>
                </Tap>
              );
            })}
          </ScrollView>
          <View style={[styles.cols, { borderColor: c.line }]}>
            <Text size={14} color={c.muted} style={{ flex: 1 }}>{coins ? '' : t.product}</Text>
            <Text size={14} color={c.muted} style={{ width: COL, textAlign: 'right' }}>{t.buy}</Text>
            <Text size={14} color={c.muted} style={{ width: COL, textAlign: 'right' }}>{t.sell}</Text>
          </View>
        </View>

        <View style={{ paddingHorizontal: 18 }}>
          {!!notice && (
            <View style={[styles.banner, { backgroundColor: c.soft }]}>
              <Icon name="info" color={c.accent} />
              <Text size={15} style={{ flex: 1 }}>{notice}</Text>
            </View>
          )}
          {has && tip && (
            <View style={[styles.banner, { backgroundColor: c.soft }]}>
              <Icon name="star" color={c.accent} />
              <Text size={15} style={{ flex: 1 }}>{t.tip}</Text>
              <Tap hitSlop={14} onPress={tipDone}>
                <Text w="bold" size={15} color={c.accent}>{t.gotIt}</Text>
              </Tap>
            </View>
          )}
          {!has && !failed && <Loading />}
          {!has && failed && (
            <View style={{ paddingVertical: 36, gap: 8 }}>
              <Text w="bold" size={21}>{t.failedTitle}</Text>
              <Text color={c.muted} style={{ marginBottom: 14 }}>{t.failedText}</Text>
              <Button label={t.retry} onPress={pull} />
            </View>
          )}
          {has && !inGroup.length && <Text color={c.muted} style={{ paddingVertical: 28 }}>{t.groupEmpty}</Text>}
          {coins && COINS.map(coin => <CoinBlock key={coin.key} coin={coin} codes={inGroup} />)}
          {inGroup.map(code => (coins && coinCodes.has(code) ? null : <Row key={code} code={code} />))}
        </View>
      </ScrollView>
      <ToastHost bottom={20} />
      </View>
      <AdBanner />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, paddingBottom: 12, backgroundColor: brand.green },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  halo: { width: 17, height: 17, borderRadius: 9, backgroundColor: '#5ed29a2e', alignItems: 'center', justifyContent: 'center' },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: brand.liveDot },
  boardHead: { flexDirection: 'row', paddingHorizontal: 34, paddingVertical: 8 },
  board: { marginHorizontal: 18, marginBottom: 20, paddingHorizontal: 16, borderRadius: 16, backgroundColor: brand.green3, borderWidth: 1, borderColor: '#d3ad4c66' },
  boardRow: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 10 },
  boardLine: { borderTopWidth: 1, borderColor: '#ffffff14' },
  chips: { paddingHorizontal: 18, paddingTop: 14, gap: 4 },
  chip: { paddingHorizontal: 15, minHeight: 42, justifyContent: 'center', borderRadius: 10 },
  cols: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 42, marginHorizontal: 18, borderBottomWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, columnGap: 8, minHeight: 62, borderBottomWidth: 1 },
  coin: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 11, borderBottomWidth: 1 },
  coinLine: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 34 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, marginTop: 12 },
});
