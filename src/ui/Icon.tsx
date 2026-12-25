import Svg, { Path } from 'react-native-svg';

const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

const paths = {
  rates: 'M3 3v18h18M7 15l4-5 3 3 6-7',
  calc: 'M6.5 3h11A2.5 2.5 0 0 1 20 5.500v13a2.500 2.500 0 0 1-2.500 2.500h-11A2.500 2.500 0 0 1 4 18.500v-13A2.500 2.500 0 0 1 6.500 3zM8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01',
  pin: `M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z${circle(12, 10, 3)}`,
  right: 'm9 6 6 6-6 6',
  left: 'm15 6-6 6 6 6',
  swap: 'M8 3 4 7l4 4M4 7h16M16 21l4-4-4-4M20 17H4',
  way: 'M3 11 21 3l-8 18-2-8z',
  back: 'M10 5a2 2 0 0 0-1.344.519l-6.328 5.740a1 1 0 0 0 0 1.481l6.328 5.741A2 2 0 0 0 10 19h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zM12 9l6 6M18 9l-6 6',
  push: 'M12 17v5M9 10.760a2 2 0 0 1-1.110 1.790l-1.780.9A2 2 0 0 0 5 15.240V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.760a2 2 0 0 0-1.110-1.790l-1.780-.9A2 2 0 0 1 15 10.760V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z',
  caretUp: 'M12 7 5 16h14z',
  caretDown: 'M12 17 5 8h14z',
  down: 'm6 9 6 6 6-6',
  check: 'm5 12.500 4.500 4.500L19 7.500',
  close: 'M6 6l12 12M18 6 6 18',
  phone: 'M22 16.900v3a2 2 0 0 1-2.200 2 19.800 19.800 0 0 1-8.600-3.100 19.500 19.500 0 0 1-6-6A19.800 19.800 0 0 1 2.100 4.200 2 2 0 0 1 4.100 2h3a2 2 0 0 1 2 1.700c.1 1 .4 1.900.7 2.800a2 2 0 0 1-.5 2.100L8.100 9.900a16 16 0 0 0 6 6l1.300-1.300a2 2 0 0 1 2.100-.4c.9.3 1.800.6 2.800.7a2 2 0 0 1 1.700 2z',
  clock: `${circle(12, 12, 9)}M12 7v5l3 2`,
  star: 'm12 3 2.800 5.700 6.200.9-4.500 4.400 1.100 6.200L12 17.300l-5.600 2.900 1.100-6.200L3 9.600l6.200-.9z',
  id: `M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z${circle(8, 11, 2)}M5 16c.6-1.300 1.700-2 3-2s2.400.7 3 2M14 10h5M14 14h4`,
  counter: 'M4 10h16v10H4zM6 10l1-6h10l1 6M8 14h2M14 14h2M8 17h8',
  share: 'M15 5.500a3 3 0 1 0 6 0 3 3 0 1 0-6 0M3 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0M15 18.500a3 3 0 1 0 6 0 3 3 0 1 0-6 0M8.700 10.600l6.600-3.700M8.700 13.400l6.600 3.700',
  theme: circle(12, 12, 9),
  shield: 'M12 3 4 6v6c0 5 3.500 8 8 9 4.500-1 8-4 8-9V6z',
  offline: 'M3 3l18 18M8.500 15.500a5 5 0 0 1 7 0M5 12a10 10 0 0 1 4-2.300M19 12a10 10 0 0 0-5-2.700M12 19h.01',
  up: 'm6 15 6-6 6 6',
  sort: 'M4 7h10M4 12h7M4 17h4M18 5v14m-3-3 3 3 3-3',
  search: `${circle(11, 11, 7)}M20 20l-4-4`,
  question: `${circle(12, 12, 9)}M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.3-1 .8-1 1.500M12 16.500h.01`,
  mail: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM3.500 6.500 12 13l8.500-6.500',
  info: `${circle(12, 12, 9)}M12 11v5M12 8h.01`,
};
export type IconName = keyof typeof paths;

export function Icon({ name, color, size = 22, fill = 'none' }: { name: IconName; color: string; size?: number; fill?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d={paths[name]} />
      {name === 'theme' && <Path d="M12 3a9 9 0 0 1 0 18z" fill={color} />}
    </Svg>
  );
}
