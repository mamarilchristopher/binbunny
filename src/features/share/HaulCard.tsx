import { Image } from 'expo-image';
import type { Ref } from 'react';
import { StyleSheet, Text, View, type HostInstance } from 'react-native';

import { thumbnailSource } from '@/features/photos/photos';
import { formatCount } from '@/lib/format';
import { colors, fonts } from '@/theme/theme';

import { CARD_HEIGHT, CARD_WIDTH } from './cardSize';

const LOCKUP = require('@/assets/brand/logo/bin-bunny-lockup-horizontal-on-dark-600.png');
const FULL = require('@/assets/mascot/bin-bunny-full-512.png');

/** Deep slate from the palette, for the small stat tiles on Ink. */
const TILE = colors.deepSlate;

export type HaulNumbers = {
  /** Photos Bin Bunny sent to Recently Deleted since install. */
  munched: number;
  /** The gallery at the first full scan and now. Null before the first full scan. */
  galleryBefore: number | null;
  galleryNow: number;
  /** Snacks eaten since install: one per snack per feed. */
  snacksEaten: number;
  /** Best Play fetch score, or null on a build without fetch. */
  fetchBest: number | null;
  /** When the first full scan counted the gallery, in milliseconds since 1970. */
  since: number | null;
};

const monthYear = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' });

/**
 * The haul card (design B, chosen by Chris 2026-12-12): since-install totals as a story-sized
 * picture. Drawn on the phone from numbers only; the one photo it can show is the picture the
 * person picked for it themselves.
 */
export function HaulCard({
  numbers,
  pictureId,
  name,
  ref,
}: {
  numbers: HaulNumbers;
  pictureId: string | null;
  /** The name the person typed for the card, if any. */
  name?: string | null;
  ref?: Ref<HostInstance>;
}) {
  const { munched, galleryBefore, galleryNow, snacksEaten, fetchBest, since } = numbers;
  const shownName = name?.trim() || null;
  const showGallery = galleryBefore !== null && galleryBefore > 0;
  const nowShare = showGallery ? Math.min(1, Math.max(0.28, galleryNow / galleryBefore)) : 1;
  const tiles = [
    fetchBest ? { value: fetchBest, label: 'Fetch best' } : null,
    snacksEaten > 0 ? { value: snacksEaten, label: 'Snacks eaten' } : null,
  ].filter((tile): tile is { value: number; label: string } => tile !== null);

  return (
    <View ref={ref} collapsable={false} style={styles.card}>
      <View style={styles.header}>
        <Image source={LOCKUP} style={styles.lockup} contentFit="contain" accessibilityLabel="Bin Bunny" />
        {pictureId || shownName ? (
          <View style={styles.person}>
            {shownName ? (
              <Text style={styles.name} numberOfLines={1}>
                {shownName}
              </Text>
            ) : null}
            {pictureId ? (
              <View style={styles.pictureRing}>
                <Image
                  source={thumbnailSource(pictureId)}
                  style={styles.picture}
                  contentFit="cover"
                  accessibilityLabel="Your picture"
                  accessibilityIgnoresInvertColors
                />
              </View>
            ) : null}
          </View>
        ) : (
          <Text style={styles.sinceInstall}>SINCE INSTALL</Text>
        )}
      </View>

      <View style={styles.hero}>
        <Text style={styles.lead}>Bin Bunny munched</Text>
        <Text style={styles.big} numberOfLines={1} adjustsFontSizeToFit>
          {formatCount(munched)}
        </Text>
        <Text style={styles.unit}>{munched === 1 ? 'photo of clutter' : 'photos of clutter'}</Text>
      </View>

      {showGallery ? (
        <View style={styles.gallery}>
          <Text style={styles.label}>MY GALLERY</Text>
          <View style={styles.bars}>
            <View style={[styles.bar, styles.barBefore]}>
              <Text style={styles.barLabel}>Before</Text>
              <Text style={styles.barNumber}>{formatCount(galleryBefore)}</Text>
            </View>
            <View style={[styles.bar, styles.barNow, { width: `${Math.round(nowShare * 100)}%` }]}>
              <Text style={[styles.barLabel, styles.onCarrot]}>Now</Text>
              <Text style={[styles.barNumber, styles.onCarrot]}>{formatCount(galleryNow)}</Text>
            </View>
          </View>
        </View>
      ) : null}

      {tiles.length > 0 ? (
        <View style={styles.tiles}>
          {tiles.map((tile) => (
            <View key={tile.label} style={styles.tile}>
              <Text style={styles.tileNumber}>{formatCount(tile.value)}</Text>
              <Text style={styles.tileLabel}>{tile.label}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.bottom}>
        <View style={styles.bubble}>
          <Text style={styles.bubbleText}>I snack on photo clutter. And sometimes carrots.</Text>
          <View style={styles.bubbleTail} />
        </View>
        <Image source={FULL} style={styles.mascot} contentFit="contain" accessibilityLabel="Bin Bunny, full and happy" />
      </View>
      {since ? <Text style={styles.footer}>Munching since {monthYear.format(new Date(since))}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    backgroundColor: colors.ink,
    paddingTop: 28,
    paddingHorizontal: 24,
    paddingBottom: 20,
    overflow: 'hidden',
  },
  header: { height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  // The lockup PNG is 600 x 160.
  lockup: { width: 98, height: 26 },
  // Lockup 98 + gap; the name gives way to the picture and ends in an ellipsis if long.
  person: { flexShrink: 1, marginLeft: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { flexShrink: 1, fontFamily: fonts.heading, fontSize: 17, lineHeight: 22, color: colors.cream },
  sinceInstall: { fontFamily: fonts.bodyExtraBold, fontSize: 10, letterSpacing: 0.8, color: colors.blush },
  pictureRing: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: colors.blush,
    overflow: 'hidden',
    backgroundColor: colors.deepSlate,
  },
  picture: { width: '100%', height: '100%' },
  hero: { marginTop: 20 },
  lead: { fontFamily: fonts.bodyExtraBold, fontSize: 17, lineHeight: 22, color: colors.cream },
  big: { fontFamily: fonts.heading, fontSize: 76, lineHeight: 86, color: colors.blush },
  unit: { fontFamily: fonts.button, fontSize: 24, lineHeight: 30, color: colors.cream },
  gallery: { marginTop: 20 },
  label: { fontFamily: fonts.bodyExtraBold, fontSize: 10, letterSpacing: 0.8, color: colors.sandLine },
  bars: { marginTop: 8, gap: 8 },
  bar: {
    height: 34,
    borderRadius: 12,
    borderWidth: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  barBefore: { width: '100%', borderColor: colors.cream },
  barNow: { backgroundColor: colors.carrot, borderColor: colors.carrot },
  barLabel: { fontFamily: fonts.bodyExtraBold, fontSize: 12, color: colors.cream },
  barNumber: { fontFamily: fonts.heading, fontSize: 18, color: colors.cream },
  // Text on Carrot is Ink, never white.
  onCarrot: { color: colors.ink },
  tiles: { marginTop: 16, flexDirection: 'row', gap: 8 },
  tile: { flex: 1, height: 68, borderRadius: 14, backgroundColor: TILE, padding: 10, gap: 2 },
  tileNumber: { fontFamily: fonts.heading, fontSize: 22, lineHeight: 27, color: colors.cream },
  tileLabel: { fontFamily: fonts.bodyExtraBold, fontSize: 11, lineHeight: 14, color: colors.blush },
  bottom: { marginTop: 'auto', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 6 },
  bubble: {
    maxWidth: 176,
    marginBottom: 46,
    backgroundColor: colors.cream,
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  bubbleText: { fontFamily: fonts.button, fontSize: 14, lineHeight: 18, color: colors.ink },
  bubbleTail: {
    position: 'absolute',
    right: -5,
    bottom: 14,
    width: 10,
    height: 10,
    backgroundColor: colors.cream,
    transform: [{ rotate: '45deg' }],
  },
  mascot: { width: 120, height: 120 },
  footer: {
    marginTop: 6,
    textAlign: 'center',
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    lineHeight: 15,
    color: colors.sandLine,
  },
});
