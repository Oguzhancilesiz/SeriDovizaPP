import * as Haptics from 'expo-haptics';
import { useEffect, type ReactNode } from 'react';
import { Image, Platform, Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, FadeInDown, FadeOutDown, interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { createStore, useStore } from '@/data/store';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';
import { brand, onGreen, useColors } from './theme';

export const tapFeedback = () => {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
};

/** Any tappable area: dims at once when touched. */
export function Tap({ style, ...rest }: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle> }) {
  return <Pressable accessibilityRole="button" {...rest} style={({ pressed }) => [style, pressed && { opacity: 0.6 }]} />;
}

export function Button({ label, icon, outline, onPress, style }: { label: string; icon?: IconName; outline?: boolean; onPress: () => void; style?: ViewStyle }) {
  const ink = outline ? brand.onGreen : brand.onGold;
  return (
    <Tap
      onPress={() => {
        tapFeedback();
        onPress();
      }}
      style={[styles.button, outline ? styles.outline : { backgroundColor: brand.gold }, style]}>
      {icon && <Icon name={icon} color={ink} />}
      <Text w="bold" size={17} color={ink} numberOfLines={1} adjustsFontSizeToFit>
        {label}
      </Text>
    </Tap>
  );
}

/** Two or three choices next to each other. */
export function Segments<K extends string>({ items, value, onChange, green }: { items: { key: K; label: string }[]; value: K; onChange: (k: K) => void; green?: boolean }) {
  const c = useColors();
  return (
    <View style={[styles.segments, { backgroundColor: green ? brand.green3 : c.soft }]}>
      {items.map(({ key, label }) => {
        const on = key === value;
        const bg = on ? (green ? '#ffffff' : c.chip) : 'transparent';
        const ink = green ? (on ? '#12211d' : brand.onGreenMuted) : on ? c.onChip : c.muted;
        return (
          <Tap
            key={key}
            accessibilityState={{ selected: on }}
            onPress={() => {
              if (!on) tapFeedback();
              onChange(key);
            }}
            style={[styles.segment, { backgroundColor: bg }]}>
            <Text w="semibold" size={green ? 16 : 15} color={ink} numberOfLines={1} adjustsFontSizeToFit>
              {label}
            </Text>
          </Tap>
        );
      })}
    </View>
  );
}

/** Banknote line pattern behind green areas. */
export function Guilloche({ x, y, size = 430 }: { x: number; y: number; size?: number }) {
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', pointerEvents: 'none' }]}>
      <Image source={require('../../assets/images/guilloche.png')} style={{ position: 'absolute', left: x, top: y, width: size, height: size }} accessible={false} />
    </View>
  );
}

/** Price cell: flashes green or red for a moment when the value changes, like the board in the shop. */
export function Price({ value, text, color, size, width, align = 'right', green }: { value: number; text: string; color: string; size: number; width?: number; align?: 'left' | 'right'; green?: boolean }) {
  const themed = useColors();
  const c = green ? onGreen : themed;
  const flash = useSharedValue(0);
  const dir = useSharedValue(0);
  const last = useSharedValue(value);
  useEffect(() => {
    if (last.value === value) return;
    dir.value = value > last.value ? 1 : 0;
    last.value = value;
    flash.value = 1;
    flash.value = withDelay(500, withTiming(0, { duration: 700 }));
  }, [value, flash, dir, last]);
  const box = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(flash.value, [0, 1], ['#00000000', dir.value ? c.upBg : c.downBg]) }));
  const ink = useAnimatedStyle(() => ({ color: interpolateColor(flash.value, [0, 1], [color, dir.value ? c.up : c.down]) }));
  return (
    <Animated.View style={[{ width, borderRadius: 6, paddingVertical: 3 }, box]}>
      <Animated.Text
        maxFontSizeMultiplier={1.2}
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[{ fontFamily: 'Archivo-Num', fontSize: size, textAlign: align, fontVariant: ['tabular-nums'], letterSpacing: -0.2 }, ink]}>
        {text}
      </Animated.Text>
    </Animated.View>
  );
}

export function Skeleton({ width, height, green }: { width: number; height: number; green?: boolean }) {
  const c = useColors();
  const still = useReducedMotion();
  const o = useSharedValue(1);
  useEffect(() => {
    if (!still) o.value = withRepeat(withTiming(0.45, { duration: 800, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [o, still]);
  const style = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ width, height, borderRadius: 6, backgroundColor: green ? brand.green2 : c.soft }, style]} />;
}

/** Bottom sheet body. The route is a native form sheet; Android and iOS both size it to this content. */
export function Sheet({ children }: { children: ReactNode }) {
  const c = useColors();
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: c.bg, paddingHorizontal: 18, paddingTop: 10, paddingBottom: Math.max(bottom, 18) }}>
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
  button: { minHeight: 54, borderRadius: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, paddingHorizontal: 14 },
  outline: { backgroundColor: brand.green, borderWidth: 1.5, borderColor: '#ffffff59' },
  segments: { flexDirection: 'row', borderRadius: 13, padding: 4 },
  segment: { flex: 1, minHeight: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  toast: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', gap: 16, backgroundColor: '#1a443a', borderRadius: 24, paddingHorizontal: 18, paddingVertical: 11, borderWidth: 1, borderColor: '#d3ad4c66' },
});
