import { StyleSheet } from 'react-native';

import { canvas } from '@/theme/extras';
import { colors, fonts, fontSizes } from '@/theme/theme';

// Custom font families carry their own weight, so no `fontWeight` is set here.
export const type = StyleSheet.create({
  display: { fontFamily: fonts.heading, fontSize: fontSizes.display, lineHeight: 44, color: colors.ink },
  title: { fontFamily: fonts.heading, fontSize: fontSizes.title, lineHeight: 35, color: colors.ink },
  heading: { fontFamily: fonts.heading, fontSize: fontSizes.heading, lineHeight: 29, color: colors.ink },
  body: { fontFamily: fonts.body, fontSize: fontSizes.bodyLarge, lineHeight: 25, color: colors.deepSlate },
  bodySmall: { fontFamily: fonts.body, fontSize: fontSizes.body, lineHeight: 21, color: colors.deepSlate },
  strong: { fontFamily: fonts.bodyExtraBold, fontSize: 16, lineHeight: 22, color: colors.ink },
  rowTitle: { fontFamily: fonts.bodyBold, fontSize: 16, lineHeight: 22, color: colors.ink },
  secondary: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, color: colors.slate },
  caption: { fontFamily: fonts.body, fontSize: fontSizes.caption, lineHeight: 18, color: colors.slate },
  sectionLabel: {
    fontFamily: fonts.bodyExtraBold,
    fontSize: 14,
    letterSpacing: 0.84,
    textTransform: 'uppercase',
    color: colors.slate,
  },
  number: { fontFamily: fonts.button, fontSize: 18, color: colors.ink },
  onInkMuted: { fontFamily: fonts.body, fontSize: 14, color: canvas.inkMuted },
});
