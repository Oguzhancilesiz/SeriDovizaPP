import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';

import { getJson } from '@/data/api';
import { parseTime } from '@/data/quotes';
import type { Quote } from '@/data/types';
import { clock, day, fmt } from '@/lib/format';
import { lang, t } from '@/lib/i18n';

import { Segments } from './kit';
import { Text } from './Text';
import { brand, useColors } from './theme';

type Range = 'week' | 'month' | 'year';
type Point = { at: number; ask: number };
type Answer = { success: boolean; points?: { time: string; bid: number; ask: number }[] };
type Result = { points: Point[] } | 'failed';

const H = 180;
/** The site records a price every hour; with only a few of them the chart would be a meaningless flat line. */
const ENOUGH = 6;
const kept = new Map<string, { at: number; result: Result }>();

async function load(symbol: string, range: Range): Promise<Result> {
  const key = `${symbol}|${range}`;
  const hit = kept.get(key);
  if (hit && Date.now() - hit.at < 5 * 60_000) return hit.result;
  try {
    const r = await getJson<Answer>(`/api/quotes/history?symbol=${encodeURIComponent(symbol)}&range=${range}`);
    if (!r.success) return 'failed';
    const points = (r.points ?? []).map(p => ({ at: parseTime(p.time), ask: p.ask })).filter(p => p.at > 0 && p.ask > 0);
    const result = { points };
    kept.set(key, { at: Date.now(), result });
    return result;
  } catch {
    return 'failed';
  }
}

export function History({ quote }: { quote: Quote }) {
  const c = useColors();
  const [range, setRange] = useState<Range>('week');
  const [state, setState] = useState<{ key: string; result: Result } | null>(null);
  const [width, setWidth] = useState(0);
  const [touch, setTouch] = useState<number | null>(null);
  const req = useRef(0);
  const key = `${quote.symbol}|${range}`;
  useEffect(() => {
    const id = ++req.current;
    load(quote.symbol, range).then(result => {
      if (id === req.current) setState({ key: `${quote.symbol}|${range}`, result });
    });
  }, [quote.symbol, range]);

  const result = state?.key === key ? state.result : null;
  const points = result && result !== 'failed' ? result.points : [];
  const text = (v: number) => fmt(v, quote.decimals, lang);

  const chart = () => {
    if (!width) return null;
    const v = points.map(p => p.ask);
    let lo = Math.min(...v), hi = Math.max(...v);
    if (lo === hi) {
      const m = lo * 0.002 || 1;
      lo -= m;
      hi += m;
    }
    const t0 = points[0]!.at, t1 = points[points.length - 1]!.at;
    const right = 14 + Math.max(text(lo).length, text(hi).length) * 7.4;
    const plot = width - right - 4, base = H - 26;
    const x = (p: Point) => 4 + ((p.at - t0) / (t1 - t0 || 1)) * plot;
    const y = (n: number) => 12 + ((hi - n) / (hi - lo)) * (base - 24);
    const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(p).toFixed(1)} ${y(p.ask).toFixed(1)}`).join('');
    const near = touch === null ? points[points.length - 1]! : points.reduce((a, b) => (Math.abs(x(b) - touch) < Math.abs(x(a) - touch) ? b : a));
    // On a nearly flat line the rounded values repeat; each is written once.
    const marks = [lo, hi, (lo + hi) / 2].filter((n, i, all) => all.findIndex(m => text(m) === text(n)) === i);
    const edge = (at: number) => (day(t0, lang) === day(t1, lang) ? clock(at) : day(at, lang));
    const label = { fontFamily: 'Archivo-Regular', fontSize: 13, fill: c.muted } as const;
    return (
      <>
        <Text size={14} num color={c.muted} style={{ height: 20 }}>
          {touch === null ? '' : `${day(near.at, lang)}${range === 'week' ? ' ' + clock(near.at) : ''}: ${text(near.ask)}`}
        </Text>
        <Svg width={width} height={H}>
          {[lo, (lo + hi) / 2, hi].map(n => (
            <Line key={n} x1={4} x2={4 + plot} y1={y(n)} y2={y(n)} stroke={c.line} />
          ))}
          {marks.map(n => (
            <SvgText key={n} x={4 + plot + 9} y={y(n) + 4} {...label}>{text(n)}</SvgText>
          ))}
          <Path d={`${line}L${x(points[points.length - 1]!)} ${base}L4 ${base}Z`} fill={brand.gold} opacity={0.16} />
          <Path d={line} fill="none" stroke={c.chart} strokeWidth={2.5} strokeLinejoin="round" />
          {touch !== null && <Line x1={x(near)} x2={x(near)} y1={8} y2={base} stroke={c.muted} strokeDasharray="3 4" />}
          <Circle cx={x(near)} cy={y(near.ask)} r={5} fill={c.chart} />
          <SvgText x={4} y={H - 6} {...label}>{edge(t0)}</SvgText>
          <SvgText x={4 + plot} y={H - 6} textAnchor="end" {...label}>{edge(t1)}</SvgText>
        </Svg>
      </>
    );
  };

  return (
    <View style={{ gap: 6 }}>
      <Segments items={[{ key: 'week', label: t.week }, { key: 'month', label: t.month }, { key: 'year', label: t.year }]} value={range} onChange={r => { setTouch(null); setRange(r); }} />
      <View
        style={{ height: H + 26, justifyContent: 'center' }}
        onLayout={e => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => points.length >= ENOUGH}
        onMoveShouldSetResponder={() => points.length >= ENOUGH}
        onResponderTerminationRequest={() => false}
        onResponderGrant={e => setTouch(e.nativeEvent.locationX)}
        onResponderMove={e => setTouch(e.nativeEvent.locationX)}
        onResponderRelease={() => setTouch(null)}
        onResponderTerminate={() => setTouch(null)}>
        <View style={{ pointerEvents: 'none' }}>
          {!result ? (
            <ActivityIndicator color={c.accent} />
          ) : points.length >= ENOUGH ? (
            chart()
          ) : (
            <Text color={c.muted} style={{ textAlign: 'center', paddingHorizontal: 24 }}>{result === 'failed' ? t.historyFailed : t.historySoon}</Text>
          )}
        </View>
      </View>
    </View>
  );
}
