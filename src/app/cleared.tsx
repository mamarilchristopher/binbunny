import { router, useLocalSearchParams } from 'expo-router';
import { Share, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { BinBunny } from '@/components/BinBunny';
import { PrimaryButton, SecondaryButton } from '@/components/Button';
import { ShareIcon } from '@/components/icons';
import { InfoBanner } from '@/components/InfoBanner';
import { Screen } from '@/components/Screen';
import { type } from '@/components/typography';
import { photosModule } from '@/features/photos/photos';
import { formatBytes, formatCount } from '@/lib/format';
import { colors } from '@/theme/theme';

const SCRAPS = [
  { left: 44, top: 30, width: 26, height: 18, color: colors.paper, rotate: '-18deg' },
  { left: 76, top: 4, width: 16, height: 12, color: colors.blush, rotate: '24deg' },
  { right: 48, top: 22, width: 24, height: 16, color: colors.paper, rotate: '15deg' },
  { right: 30, top: 70, width: 14, height: 10, color: colors.binBlueLight, rotate: '-30deg' },
  { left: 28, top: 84, width: 14, height: 10, color: colors.carrot, rotate: '35deg' },
] as const;

/** The shredding clip's Full face appears at 2.62 s; the numbers fade in with it (ANIMATIONS.md). */
const NUMBERS_DELAY_MS = 2600;

/**
 * Screen 5, Cleared. Reached only after iOS confirmed the delete, so the shred plays
 * only for photos that really went to Recently Deleted.
 */
export default function Cleared() {
  const params = useLocalSearchParams<{ count?: string; bytes?: string; packId?: string; wordId?: string }>();
  // A clear from word search goes back to search; a pack clear offers the next pack.
  const fromSearch = Boolean(params.wordId);
  const count = Number(params.count ?? 0);
  const bytes = params.bytes ? Number(params.bytes) : null;
  // With Reduce Motion the still Full pose shows, with paper scraps drawn around it.
  const reduceMotion = useReducedMotion();

  async function nextPack() {
    const packs = (await photosModule?.getPacks()) ?? [];
    const next = packs.filter((pack) => pack.count > 0).sort((a, b) => b.count - a.count)[0];
    if (next) {
      router.replace({ pathname: '/pack/[id]', params: { id: next.id } });
    } else {
      router.replace('/report');
    }
  }

  async function shareNumbers() {
    await Share.share({ message: `Bin Bunny just shredded ${formatCount(count)} junk photos.` });
  }

  return (
    <Screen
      scroll
      footer={
        <>
          {fromSearch ? (
            <PrimaryButton label="Search another word" onPress={() => router.replace('/search')} />
          ) : (
            <PrimaryButton label="Next pack" onPress={nextPack} />
          )}
          <SecondaryButton label="Share my numbers" icon={<ShareIcon />} onPress={shareNumbers} />
        </>
      }
    >
      <View style={styles.stage}>
        {reduceMotion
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
        <BinBunny state="shredding" size={176} />
      </View>
      <Animated.View entering={FadeIn.delay(NUMBERS_DELAY_MS).duration(300)} style={styles.numbers}>
        <Text style={[type.display, styles.center]}>{formatCount(count)} shredded</Text>
        {bytes ? (
          <Text style={[type.bodySmall, styles.center]}>{formatBytes(bytes)} frees up when the bin empties.</Text>
        ) : null}
      </Animated.View>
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
  scrap: { position: 'absolute', borderWidth: 2, borderColor: colors.ink, borderRadius: 3 },
  center: { textAlign: 'center' },
});
