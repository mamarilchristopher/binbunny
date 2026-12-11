import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { ChevronLeftIcon } from '@/components/icons';
import { border, colors, radius } from '@/theme/theme';

/**
 * The round back button at the top left. Goes back when there is a screen to go back to,
 * otherwise to `fallback` (screens reached with replace have nothing behind them).
 */
export function BackButton({ fallback }: { fallback?: Href }) {
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else if (fallback) router.replace(fallback);
  };
  return (
    <Pressable
      onPress={goBack}
      accessibilityRole="button"
      accessibilityLabel="Back"
      style={({ pressed }) => [styles.back, pressed && styles.pressed]}
    >
      <ChevronLeftIcon />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  back: {
    width: 44,
    height: 44,
    borderRadius: radius.row,
    backgroundColor: colors.paper,
    borderWidth: border.width,
    borderColor: border.color,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.85 },
});
