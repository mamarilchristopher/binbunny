import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { BinBunny } from '@/components/BinBunny';
import { PrimaryButton, SecondaryButton, TextButton } from '@/components/Button';
import { InfoBanner } from '@/components/InfoBanner';
import { PackRow } from '@/components/PackRow';
import { Screen } from '@/components/Screen';
import { type } from '@/components/typography';
import { usePacks } from '@/features/packs/usePacks';
import type { Pack } from '@/features/photos/photos';
import { packQueue, skipPack, useSession } from '@/features/session/session';
import { formatBytes, formatCount } from '@/lib/format';
import { colors, fonts } from '@/theme/theme';

const SCRAPS = [
  { left: 44, top: 30, width: 26, height: 18, color: colors.paper, rotate: '-18deg' },
  { left: 76, top: 4, width: 16, height: 12, color: colors.blush, rotate: '24deg' },
  { right: 48, top: 22, width: 24, height: 16, color: colors.paper, rotate: '15deg' },
  { right: 30, top: 70, width: 14, height: 10, color: colors.binBlueLight, rotate: '-30deg' },
  { left: 28, top: 84, width: 14, height: 10, color: colors.carrot, rotate: '35deg' },
] as const;

/**
 * The shredding clip's Full face appears at 2.62 s; the numbers fade in with it (ANIMATIONS.md).
 * The carrot feast's gulp and sigh come at the same time, 2.6 s in.
 */
const NUMBERS_DELAY_MS = 2600;

/**
 * Screen 5, Cleared. Reached only after iOS confirmed the delete, so the shred plays
 * only for photos that really went to Recently Deleted. "Want your receipt?" opens this
 * session's receipt to share; since-install totals live on the haul card, from the report.
 * After the Carrot snack (the carrot easter egg), Bin Bunny feasts on carrots instead, once,
 * then lies back in the bin belly up.
 */
export default function Cleared() {
  const params = useLocalSearchParams<{
    count?: string;
    bytes?: string;
    packId?: string;
    wordId?: string;
    fetchScore?: string;
    fetchBest?: string;
    newBest?: string;
    carrots?: string;
  }>();
  // A clear from word search goes back to search; from fetch, it offers another game; a snack
  // clear offers the next snack.
  const fromSearch = Boolean(params.wordId);
  const fromFetch = Boolean(params.fetchScore);
  const fromCarrots = Boolean(params.carrots);
  const fetchScore = Number(params.fetchScore ?? 0);
  const count = Number(params.count ?? 0);
  const bytes = params.bytes ? Number(params.bytes) : null;
  // With Reduce Motion the still Full pose shows, with paper scraps drawn around it.
  const reduceMotion = useReducedMotion();
  const { packs, loading } = usePacks();
  const { skipped } = useSession();
  const queue = packQueue(packs, params.packId, skipped);
  const upNext = fromSearch || fromFetch ? undefined : queue[0];

  const openPack = (pack: Pack) => router.replace({ pathname: '/pack/[id]', params: { id: pack.id } });
  const doneForNow = () => router.replace('/report');

  return (
    <Screen
      scroll
      footer={
        <>
          {fromFetch ? (
            <PrimaryButton label="Play fetch again" onPress={() => router.replace('/fetch')} />
          ) : fromSearch ? (
            <PrimaryButton label="Search another word" onPress={() => router.replace('/search')} />
          ) : upNext || loading ? (
            <PrimaryButton label="Next snack" onPress={() => upNext && openPack(upNext)} disabled={!upNext} />
          ) : (
            <PrimaryButton label="Back to report" onPress={doneForNow} />
          )}
          {/* The session so far as a receipt to share (design C, decision 76). */}
          <SecondaryButton label="Want your receipt?" onPress={() => router.push('/receipt')} />
          {fromFetch || fromSearch || upNext ? <TextButton label="Done for now" onPress={doneForNow} /> : null}
        </>
      }
    >
      <View style={styles.stage}>
        {reduceMotion && !fromCarrots
          ? SCRAPS.map((scrap, index) => (
              <View
                key={index}
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={[
                  styles.scrap,
                  {
                    left: 'left' in scrap ? scrap.left : undefined,
                    right: 'right' in scrap ? scrap.right : undefined,
                    top: scrap.top,
                    width: scrap.width,
                    height: scrap.height,
                    backgroundColor: scrap.color,
                    transform: [{ rotate: scrap.rotate }],
                  },
                ]}
              />
            ))
          : null}
        {fromCarrots ? (
          <BinBunny state="lounging" intro="feast" size={176} />
        ) : (
          <BinBunny state="shredding" size={176} />
        )}
      </View>
      <Animated.View entering={FadeIn.delay(NUMBERS_DELAY_MS).duration(300)} style={styles.numbers}>
        <Text style={[type.display, styles.center]}>{formatCount(count)} munched</Text>
        {bytes ? (
          <Text style={[type.bodySmall, styles.center]}>{formatBytes(bytes)} frees up when the bin empties.</Text>
        ) : null}
        {fromFetch ? (
          <Text style={[styles.fetchScore, styles.center]}>
            {params.newBest
              ? `New fetch high score! ${formatCount(fetchScore)}`
              : `Fetch score ${formatCount(fetchScore)}. Best: ${formatCount(Number(params.fetchBest ?? fetchScore))}`}
          </Text>
        ) : null}
      </Animated.View>
      {upNext ? (
        <Animated.View entering={FadeIn.delay(NUMBERS_DELAY_MS).duration(300)} style={styles.upNext}>
          <View style={styles.upNextHeader}>
            <Text style={type.sectionLabel}>Up next</Text>
            {queue.length > 1 ? <TextButton label="Skip this snack" onPress={() => skipPack(upNext.id)} /> : null}
          </View>
          <PackRow pack={upNext} onPress={openPack} />
        </Animated.View>
      ) : null}
      <InfoBanner title="Want the space right now?">
        Open Photos, go to Recently Deleted, then tap Delete All. Otherwise iOS empties it in about 30 days.
      </InfoBanner>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Room above the mascot for the cards that fall into the bin.
  stage: { height: 176, marginTop: 56, alignItems: 'center', justifyContent: 'center' },
  numbers: { gap: 4 },
  fetchScore: { fontFamily: fonts.heading, fontSize: 22, lineHeight: 28, color: colors.binBlue, marginTop: 6 },
  scrap: { position: 'absolute', borderWidth: 2, borderColor: colors.ink, borderRadius: 3 },
  center: { textAlign: 'center' },
  upNext: { gap: 6 },
  upNextHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
});
