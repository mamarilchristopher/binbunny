import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, spacing } from '@/theme/theme';

type Props = {
  children: ReactNode;
  /** Scrolls the body. Use `footer` for buttons that stay at the bottom. */
  scroll?: boolean;
  footer?: ReactNode;
  gap?: number;
  style?: ViewStyle;
};

/** Cream page with the brand's 24 pt padding and safe-area insets. */
export function Screen({ children, scroll = false, footer, gap = spacing.md, style }: Props) {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.content, { gap }, style]}
          // A focused field scrolls clear of the keyboard (iOS), and buttons work with it open.
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, styles.fill, { gap }, style]}>{children}</View>
      )}
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  fill: { flex: 1 },
  content: { paddingHorizontal: spacing.screen, paddingTop: spacing.lg, paddingBottom: spacing.lg },
  footer: { paddingHorizontal: spacing.screen, paddingBottom: spacing.sm, gap: spacing.md },
});
