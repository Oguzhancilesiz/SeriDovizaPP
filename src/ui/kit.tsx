import * as Haptics from 'expo-haptics';
import { useEffect, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, FadeOut, FadeOutDown, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { createStore, useStore } from '@/data/store';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';
import { brand, useColors } from './theme';

export const tapFeedback = () => {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
};

/** Any tappable area: dims at once when touched. */
export function Tap({ style, ...rest }: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle> }) {
  return <Pressable accessibilityRole="button" {...rest} style={({ pressed }) => [style, pressed && { opacity: 0.6 }]} />;
}

/** The main action of a screen. `soft` is the quieter one next to it; without a label it is a square icon button. */
export function Button({ label, icon, soft, gold, compact, onPress, style }: { label: string; icon?: IconName; soft?: boolean; gold?: boolean; compact?: boolean; onPress: () => void; style?: ViewStyle }) {
  const c = useColors();
  const ink = gold ? brand.onGold : soft ? c.ink : c.onCta;
  return (
    <Tap
      accessibilityLabel={label}
      onPress={() => {
        tapFeedback();
        onPress();
      }}
      style={[styles.button, { backgroundColor: gold ? brand.gold : soft ? c.soft : c.cta }, compact && styles.compact, style]}>
      {icon && <Icon name={icon} color={ink} fill={icon === 'way' || icon === 'phone' ? ink : 'none'} />}
      {!compact && (
        <Text w="bold" size={17} color={ink} numberOfLines={1} adjustsFontSizeToFit>
          {label}
        </Text>
      )}
    </Tap>
  );
}

/** Round button on the dark top of a screen. */
export function RoundButton({ icon, label, on, onPress }: { icon: IconName; label: string; on?: boolean; onPress: () => void }) {
  return (
    <Tap accessibilityLabel={label} accessibilityState={on === undefined ? undefined : { selected: on }} hitSlop={6} onPress={onPress} style={styles.round}>
      <Icon name={icon} size={21} color={on ? brand.gold : brand.onHero} fill={on ? brand.gold : 'none'} />
    </Tap>
  );
}

/** Two or three choices next to each other, on the dark top. `strong` paints the chosen one white. */
export function Segments<K extends string>({ items, value, onChange, strong }: { items: { key: K; label: string }[]; value: K; onChange: (k: K) => void; strong?: boolean }) {
  return (
    <View style={[styles.segments, strong && { backgroundColor: '#0000003D' }]}>
      {items.map(({ key, label }) => {
        const on = key === value;
        return (
          <Tap
            key={key}
            accessibilityState={{ selected: on }}
            onPress={() => {
              if (!on) tapFeedback();
              onChange(key);
            }}
            style={[styles.segment, on && { backgroundColor: strong ? '#FFFFFF' : brand.onHeroSoft }]}>
            <Text w="semibold" size={15} color={on ? (strong ? '#08131A' : brand.onHero) : brand.onHeroMuted} numberOfLines={1} adjustsFontSizeToFit>
              {label}
            </Text>
          </Tap>
        );
      })}
    </View>
  );
}

/** Dark area at the top of a screen. */
export function Hero({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return <View style={[{ backgroundColor: c.hero2, backgroundImage: `linear-gradient(175deg, ${c.hero}, ${c.hero2})` }, style]}>{children}</View>;
}

/** Lights up a row for a moment when its price moves. */
export function Glow({ move }: { move: 0 | 1 | -1 }) {
  const c = useColors();
  if (!move) return null;
  return (
    <Animated.View
      entering={FadeIn.duration(160)}
      exiting={FadeOut.duration(700)}
      style={[StyleSheet.absoluteFill, { pointerEvents: 'none', backgroundImage: `linear-gradient(90deg, ${(move > 0 ? c.upGlow : c.downGlow).slice(0, 7)}00, ${move > 0 ? c.upGlow : c.downGlow})` }]}
    />
  );
}

export function Skeleton({ width, height, round, hero }: { width: number; height: number; round?: boolean; hero?: boolean }) {
  const c = useColors();
  const still = useReducedMotion();
  const o = useSharedValue(1);
  useEffect(() => {
    if (!still) o.value = withRepeat(withTiming(0.45, { duration: 800, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [o, still]);
  const style = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ width, height, borderRadius: round ? height / 2 : 8, backgroundColor: hero ? brand.onHeroSoft : c.soft }, style]} />;
}

/** Bottom sheet body. The route is a native form sheet; Android and iOS both size it to this content. */
export function Sheet({ children }: { children: ReactNode }) {
  const c = useColors();
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: c.bg, paddingHorizontal: 20, paddingTop: 10, paddingBottom: Math.max(bottom, 18) }}>
      <View style={{ width: 40, height: 5, borderRadius: 5, backgroundColor: c.handle, alignSelf: 'center', marginBottom: 16 }} />
      {children}
    </View>
  );
}

/* Short message at the bottom */
type Action = { label: string; run: () => void };
const toastStore = createStore<{ id: number; text: string; action?: Action }>({ id: 0, text: '' });
let toastTimer: ReturnType<typeof setTimeout> | undefined;
/** With an action ("Geri al") the message stays five seconds, so there is time to press it. */
export function toast(text: string, action?: Action) {
  clearTimeout(toastTimer);
  toastStore.set({ id: toastStore.get().id + 1, text, action });
  toastTimer = setTimeout(() => toastStore.set({ text: '', action: undefined }), action ? 5000 : 2200);
}
export function ToastHost({ bottom = 100 }: { bottom?: number }) {
  const text = useStore(toastStore, s => s.text);
  const id = useStore(toastStore, s => s.id);
  const action = useStore(toastStore, s => s.action);
  if (!text) return null;
  return (
    <Animated.View key={id} entering={FadeInDown.duration(180)} exiting={FadeOutDown.duration(160)} style={[styles.toast, { bottom, pointerEvents: action ? 'box-none' : 'none' }]} accessibilityLiveRegion="polite">
      <Text w="semibold" size={15} color="#ffffff">
        {text}
      </Text>
      {action && (
        <Tap
          hitSlop={12}
          onPress={() => {
            tapFeedback();
            toastStore.set({ text: '', action: undefined });
            action.run();
          }}>
          <Text w="bold" size={15} color={brand.gold}>{action.label}</Text>
        </Tap>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 58, borderRadius: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 14 },
  compact: { width: 64, paddingHorizontal: 0 },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: brand.onHeroSoft, alignItems: 'center', justifyContent: 'center' },
  segments: { flexDirection: 'row', borderRadius: 26, padding: 4 },
  segment: { flex: 1, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  toast: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', gap: 16, backgroundColor: '#1D3644', borderRadius: 24, paddingHorizontal: 18, paddingVertical: 11, borderWidth: 1, borderColor: '#FFD16666' },
});
