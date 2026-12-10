import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { canvas } from '@/theme/extras';
import { border, colors, fonts, fontSizes, radius, sizes } from '@/theme/theme';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  icon?: ReactNode;
  accessibilityHint?: string;
};

/** Carrot fill with Ink text (never white), 56 pt tall, 2 pt Ink border. */
export function PrimaryButton({ label, onPress, disabled, busy, icon, accessibilityHint }: Props) {
  const inactive = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!inactive, busy: !!busy }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [styles.primary, pressed && styles.pressed, inactive && styles.disabled]}
    >
      {busy ? <ActivityIndicator color={colors.ink} /> : null}
      {!busy && icon ? <View>{icon}</View> : null}
      <Text style={styles.primaryLabel}>{label}</Text>
    </Pressable>
  );
}

/** Clear fill, Ink border, 48 pt tall. */
export function SecondaryButton({ label, onPress, disabled, busy, icon, accessibilityHint }: Props) {
  const inactive = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!inactive, busy: !!busy }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [styles.secondary, pressed && styles.pressed, inactive && styles.disabled]}
    >
      {icon ? <View>{icon}</View> : null}
      <Text style={styles.secondaryLabel}>{label}</Text>
    </Pressable>
  );
}

/** Plain text link in Bin blue, at least 44 pt tall. */
export function TextButton({ label, onPress, disabled }: Pick<Props, 'label' | 'onPress' | 'disabled'>) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.text, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <Text style={styles.textLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  primary: {
    height: sizes.primaryButtonHeight,
    borderRadius: radius.button,
    backgroundColor: colors.carrot,
    borderWidth: border.width,
    borderColor: border.color,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  primaryLabel: { fontFamily: fonts.button, fontSize: fontSizes.buttonLarge, color: colors.ink },
  secondary: {
    height: sizes.secondaryButtonHeight,
    borderRadius: canvas.radiusSecondary,
    backgroundColor: 'transparent',
    borderWidth: border.width,
    borderColor: border.color,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  secondaryLabel: { fontFamily: fonts.button, fontSize: fontSizes.button, color: colors.ink },
  text: { minHeight: sizes.minTouchTarget, justifyContent: 'center', paddingHorizontal: 6 },
  textLabel: { fontFamily: fonts.bodyExtraBold, fontSize: 16, color: colors.binBlue },
  pressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  disabled: { opacity: 0.45 },
});
