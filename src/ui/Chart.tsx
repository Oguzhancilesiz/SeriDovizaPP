import { useEffect, useId, useMemo, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import { ENOUGH, useHistory, type Point } from '@/data/history';
import { linePath, place, thin } from '@/lib/chart';

import { useColors } from './theme';

/** Uncovers its content from left to right, as if the line were being drawn. */
function Reveal({ width, height, children }: { width: number; height: number; children: ReactNode }) {
  const still = useReducedMotion();
  const w = useSharedValue(still ? width : 0);
  useEffect(() => {
    w.value = withTiming(width, { duration: 750, easing: Easing.out(Easing.cubic) });
  }, [w, width]);
  const style = useAnimatedStyle(() => ({ width: w.value }));
  return <Animated.View style={[{ height, overflow: 'hidden' }, style]}><View style={{ width, height }}>{children}</View></Animated.View>;
}

/** Area chart over the full width. `at` is the index of the marked point. */
export function Chart({ points, width, height, color, at, strokeWidth = 2.5 }: { points: Point[]; width: number; height: number; color: string; at?: number; strokeWidth?: number }) {
  const id = 'area' + useId().replace(/\W/g, '');
  const xy = useMemo(() => place(points, width, height, 10), [points, width, height]);
  const line = useMemo(() => linePath(xy), [xy]);
  const mark = at === undefined ? undefined : xy[at];
  return (
    <Reveal width={width} height={height}>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity={0.32} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Path d={`${line}L${width} ${height}L0 ${height}Z`} fill={`url(#${id})`} />
        <Path d={line} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" strokeLinecap="round" />
        {mark && (
          <>
            <Line x1={mark[0]} x2={mark[0]} y1={0} y2={height} stroke="#ffffff" strokeOpacity={0.35} strokeDasharray="3 4" />
            <Circle cx={mark[0]} cy={mark[1]} r={11} fill={color} fillOpacity={0.25} />
            <Circle cx={mark[0]} cy={mark[1]} r={5} fill={color} />
          </>
        )}
      </Svg>
    </Reveal>
  );
}

const SW = 54, SH = 26;
/** One week of a product as a small line in its row. Empty until enough prices are recorded. */
export function Spark({ symbol }: { symbol: string }) {
  const c = useColors();
  const history = useHistory(symbol, 'week');
  const drawn = useMemo(() => {
    if (!Array.isArray(history) || history.length < ENOUGH) return null;
    const p = thin(history, 24);
    return { d: linePath(place(p, SW - 4, SH, 3)), rose: p[p.length - 1]!.ask >= p[0]!.ask };
  }, [history]);
  return (
    <View style={{ width: SW, height: SH }}>
      {drawn && (
        <Svg width={SW} height={SH}>
          <Path d={drawn.d} transform="translate(2 0)" fill="none" stroke={drawn.rose ? c.up : c.down} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        </Svg>
      )}
    </View>
  );
}
