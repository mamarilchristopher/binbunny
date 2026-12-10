// Bin Bunny design tokens, v1.0 (11 Dec 2026).
// Source of truth for colour, type and shape in the app. See ../BRAND.md.

export const colors = {
  cream: '#FFF6E9', // app background
  paper: '#FFFFFF', // cards
  ink: '#1B1F3B', // text, borders, outlines
  carrot: '#FF7A1A', // primary buttons and pack icons. Text on Carrot is Ink, never white
  iconOrange: '#FF8A2B', // app icon background only
  binBlue: '#2457E6', // selection, links, the chosen plan
  binBlueLight: '#4B78FF', // the bin's rim, small accents
  blush: '#FFB27A', // chips, big numbers on Ink, ears and cheeks
  skyTint: '#E4ECFF', // info banners
  sandLine: '#E9DCC8', // quiet borders
  deepSlate: '#3A405C', // body text on Cream
  slate: '#5B6178', // secondary text
} as const;

// Font names follow the @expo-google-fonts naming pattern.
// Check them against the installed packages before first use.
export const fonts = {
  heading: 'Fredoka_700Bold',
  button: 'Fredoka_600SemiBold',
  body: 'Nunito_400Regular',
  bodySemiBold: 'Nunito_600SemiBold',
  bodyBold: 'Nunito_700Bold',
  bodyExtraBold: 'Nunito_800ExtraBold',
} as const;

export const fontSizes = {
  display: 40,
  title: 32,
  heading: 26,
  buttonLarge: 19,
  button: 17,
  bodyLarge: 17,
  body: 15,
  caption: 13,
} as const;

export const radius = {
  card: 18,
  button: 18,
  row: 14,
  photoTile: 12,
} as const;

export const spacing = {
  screen: 24,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const border = {
  width: 2,
  color: colors.ink,
  quiet: colors.sandLine,
} as const;

export const sizes = {
  primaryButtonHeight: 56,
  secondaryButtonHeight: 48,
  minTouchTarget: 44,
} as const;

export const theme = { colors, fonts, fontSizes, radius, spacing, border, sizes } as const;
export type Theme = typeof theme;
