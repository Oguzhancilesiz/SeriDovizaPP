import { Text as RNText, type TextProps } from 'react-native';

import { font, useColors } from './theme';

type Props = TextProps & { w?: keyof typeof font; size?: number; color?: string; num?: boolean };

/** Archivo text. Large text settings are followed up to 1.35x so price columns keep fitting. */
export function Text({ w = 'regular', size = 16, color, num, style, ...rest }: Props) {
  const c = useColors();
  return (
    <RNText
      maxFontSizeMultiplier={1.35}
      {...rest}
      style={[{ fontFamily: font[w], fontSize: size, lineHeight: Math.round(size * (size > 26 ? 1.14 : 1.32)), color: color ?? c.ink }, num && { fontVariant: ['tabular-nums'] }, style]}
    />
  );
}
