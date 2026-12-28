import { useId } from 'react';
import { Image, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

const flags: Record<string, number> = {
  us: require('../../assets/flags/us.png'),
  eu: require('../../assets/flags/eu.png'),
  gb: require('../../assets/flags/gb.png'),
  ch: require('../../assets/flags/ch.png'),
  ca: require('../../assets/flags/ca.png'),
  au: require('../../assets/flags/au.png'),
  sa: require('../../assets/flags/sa.png'),
  jp: require('../../assets/flags/jp.png'),
};

export function Coin({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Circle cx={20} cy={20} r={19.500} fill="#e2bd56" stroke="#9c7620" />
      <Circle cx={20} cy={20} r={15.500} fill="#e9c866" stroke="#b98f2c" strokeWidth={1.600} />
    </Svg>
  );
}

function Bar({ size, silver }: { size: number; silver: boolean }) {
  const [round, a, b, line] = silver ? ['#dfe5e8', '#ffffff', '#93a0a6', '#7d8a90'] : ['#f4db93', '#ffe9a8', '#c48a1c', '#a8730f'];
  const id = 'bar' + useId().replace(/\W/g, '');
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={a} />
          <Stop offset="1" stopColor={b} />
        </LinearGradient>
      </Defs>
      <Circle cx={20} cy={20} r={20} fill={round} />
      <Rect x={8.5} y={12.5} width={23} height={15} rx={3} fill={`url(#${id})`} stroke={line} strokeWidth={0.8} transform="rotate(-14 20 20)" />
    </Svg>
  );
}

/** Flag, flag pair, ingot or coin, centred in a square of `size`. */
export function Mark({ icon, size = 36 }: { icon: string; size?: number }) {
  const [kind = '', extra] = icon.split(' ');
  const box = { width: size, height: size, alignItems: 'center', justifyContent: 'center' } as const;
  const flag = flags[kind];
  const second = extra ? flags[extra] : undefined;
  if (flag && second) {
    const s = size * 0.7;
    return (
      <View style={box}>
        <Image source={flag} style={{ position: 'absolute', left: 0, top: 0, width: s, height: s }} />
        <Image source={second} style={{ position: 'absolute', right: 0, bottom: 0, width: s, height: s }} />
      </View>
    );
  }
  if (flag) return <Image source={flag} style={{ width: size, height: size }} />;
  return <View style={box}>{kind === 'coin' ? <Coin size={Math.min(size, (Number(extra) || 26) * (size / 34))} /> : <Bar size={size} silver={extra === 's'} />}</View>;
}
