import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/theme/theme';

/** Sky-tint banner for information, such as the safety-rail note. */
export function InfoBanner({ icon, title, children }: { icon?: ReactNode; title?: string; children?: ReactNode }) {
  return (
    <View style={styles.banner} accessibilityRole="text">
      {icon ? <View style={styles.icon}>{icon}</View> : null}
      <View style={styles.body}>
        {title ? <Text style={styles.title}>{title}</Text> : null}
        {typeof children === 'string' ? <Text style={styles.text}>{children}</Text> : children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.skyTint,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  icon: { flexShrink: 0 },
  body: { flex: 1, gap: 4 },
  title: { fontFamily: fonts.bodyExtraBold, fontSize: 15, color: colors.ink },
  text: { fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 20, color: colors.ink },
});
