import SegmentedControlNative, { type SegmentedControlProps } from '@react-native-segmented-control/segmented-control';
import * as Haptics from 'expo-haptics';
import type { ComponentType, ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { Fonts, Radius, Space, usePalette } from '@/theme';

// The library ships pre-React-19 class typings; the component itself works fine.
const SegmentedControl = SegmentedControlNative as unknown as ComponentType<SegmentedControlProps>;

export function tap() {
  if (Platform.OS === 'ios') Haptics.selectionAsync().catch(() => {});
}

export function Screen({ children }: { children: ReactNode }) {
  const p = usePalette();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: p.background }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ padding: Space.xl, paddingTop: Space.sm, paddingBottom: 170, gap: Space.lg }}
      keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export function Card({ children, style, muted }: { children: ReactNode; style?: StyleProp<ViewStyle>; muted?: boolean }) {
  const p = usePalette();
  return (
    <View
      style={[
        { backgroundColor: muted ? p.cardMuted : p.card, borderRadius: Radius.lg, padding: Space.lg, gap: Space.md, borderCurve: 'continuous' },
        style,
      ]}>
      {children}
    </View>
  );
}

export function T({
  children,
  variant = 'body',
  style,
  numberOfLines,
}: {
  children: ReactNode;
  variant?: 'display' | 'title' | 'headline' | 'body' | 'callout' | 'caption' | 'label';
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  const p = usePalette();
  const v: Record<string, TextStyle> = {
    display: { fontFamily: Fonts.serif, fontSize: 30, fontWeight: '600', color: p.text, letterSpacing: -0.4 },
    title: { fontFamily: Fonts.serif, fontSize: 24, fontWeight: '600', color: p.text },
    headline: { fontSize: 16, fontWeight: '700', color: p.text },
    body: { fontSize: 15, color: p.text, lineHeight: 21 },
    callout: { fontSize: 14, color: p.text, lineHeight: 20 },
    caption: { fontSize: 13, color: p.textSecondary, lineHeight: 18 },
    label: { fontSize: 12, fontWeight: '600', color: p.textSecondary, textTransform: 'uppercase', letterSpacing: 0.4 },
  };
  return (
    <Text style={[v[variant], style]} numberOfLines={numberOfLines}>
      {children}
    </Text>
  );
}

export function Chip({ label, selected, onPress, accent }: { label: string; selected?: boolean; onPress: () => void; accent?: boolean }) {
  const p = usePalette();
  const bg = selected ? (accent ? p.accentSoft : p.inverse) : p.card;
  const fg = selected ? (accent ? p.accentText : p.onInverse) : p.text;
  const border = selected ? (accent ? p.accent : p.inverse) : p.border;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [styles.chip, { backgroundColor: bg, borderColor: border, opacity: pressed ? 0.7 : 1 }]}>
      <Text style={{ color: fg, fontSize: 14, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

export function Button({
  label,
  onPress,
  kind = 'primary',
  icon,
  style,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'accent' | 'secondary';
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const p = usePalette();
  const bg = kind === 'primary' ? p.inverse : kind === 'accent' ? p.accent : p.card;
  const fg = kind === 'primary' ? p.onInverse : kind === 'accent' ? p.onAccent : p.text;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, borderColor: kind === 'secondary' ? p.border : bg, opacity: pressed ? 0.75 : 1 },
        style,
      ]}>
      {icon}
      <Text style={{ color: fg, fontSize: 16, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}

export function Segmented({ values, index, onChange }: { values: string[]; index: number; onChange: (i: number) => void }) {
  return (
    <SegmentedControl
      values={values}
      selectedIndex={index}
      onChange={(e) => {
        tap();
        onChange(e.nativeEvent.selectedSegmentIndex);
      }}
      style={{ height: 34 }}
    />
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    minHeight: 50,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Space.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Space.lg,
    borderCurve: 'continuous',
  },
});
