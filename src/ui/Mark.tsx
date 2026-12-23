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
  const [a, b, line] = silver ? ['#eef1f2', '#a9b3b6', '#869196'] : ['#f0d47e', '#c79c36', '#9c7620'];
  const id = 'bar' + useId().replace(/\W/g, '');
  return (
    <Svg width={size} height={size * 0.6} viewBox="0 0 30 18">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={a} />
          <Stop offset="1" stopColor={b} />
        </LinearGradient>
      </Defs>
      <Rect x={0.5} y={0.5} width={29} height={17} rx={3} fill={`url(#${id})`} stroke={line} />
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
  return <View style={box}>{kind === 'coin' ? <Coin size={Math.min(size, (Number(extra) || 26) * (size / 34))} /> : <Bar size={size * 0.84} silver={extra === 's'} />}</View>;
}
