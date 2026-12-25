import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown, FadeInUp, FadeOutDown, FadeOutUp, LayoutAnimationConfig } from 'react-native-reanimated';

import { font } from './theme';

/** 1 or -1 for a moment after `value` rises or falls, otherwise 0. */
export function useMove(value: number): 0 | 1 | -1 {
  const [seen, setSeen] = useState(value);
  const [move, setMove] = useState<0 | 1 | -1>(0);
  if (value !== seen) {
    setSeen(value);
    setMove(value > seen ? 1 : -1);
  }
  useEffect(() => {
    if (!move) return;
    const timer = setTimeout(() => setMove(0), 1300);
    return () => clearTimeout(timer);
  }, [move, seen]);
  return move;
}

/** Sora's tabular digits are 0.676 em wide, marks 0.27; the row is drawn a little tighter than that. */
const TIGHT = 0.05;
export const rollingWidth = (text: string, size: number) => [...text].reduce((w, ch) => w + ((/\d/.test(ch) ? 0.676 : 0.27) - TIGHT) * size, 0);

/** A price whose digits roll to their new value: up when it rises, down when it falls. Digits that stay do not move. */
export function Rolling({ text, size, color, move, w = 'bold' }: { text: string; size: number; color: string; move: 0 | 1 | -1; w?: keyof typeof font }) {
  const chars = [...text];
  const line = Math.round(size * 1.24);
  return (
    <LayoutAnimationConfig skipEntering>
      <View style={{ flexDirection: 'row', height: line, overflow: 'hidden' }}>
        {chars.map((ch, i) => (
          // Counted from the right, so the decimals keep their place when a digit is added in front.
          <View key={chars.length - i} style={{ height: line, marginRight: i < chars.length - 1 ? -size * TIGHT : 0 }}>
            <Animated.Text
              key={ch}
              allowFontScaling={false}
              entering={(move < 0 ? FadeInUp : FadeInDown).duration(320)}
              exiting={(move < 0 ? FadeOutDown : FadeOutUp).duration(220)}
              style={{ fontFamily: font[w], fontSize: size, lineHeight: line, color, fontVariant: ['tabular-nums'] }}>
              {ch}
            </Animated.Text>
          </View>
        ))}
      </View>
    </LayoutAnimationConfig>
  );
}
