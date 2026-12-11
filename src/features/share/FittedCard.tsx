import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { border, radius, spacing } from '@/theme/theme';

import { CARD_HEIGHT, CARD_WIDTH } from './cardSize';

/**
 * Shows a share card on screen, scaled down only on phones narrower than the card plus the
 * screen padding. The card inside keeps its 360 x 640 size, so the picture taken of it is the
 * same on every phone. The rounded Ink frame is for the screen only, not the picture.
 */
export function FittedCard({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  const scale = Math.min(1, (width - spacing.screen * 2) / CARD_WIDTH);
  return (
    <View style={[styles.frame, { width: CARD_WIDTH * scale + 4, height: CARD_HEIGHT * scale + 4 }]}>
      <View style={[styles.inner, { transform: [{ scale }] }]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignSelf: 'center',
    borderRadius: radius.card,
    borderWidth: border.width,
    borderColor: border.color,
    overflow: 'hidden',
  },
  inner: { width: CARD_WIDTH, height: CARD_HEIGHT, transformOrigin: 'top left' },
});
