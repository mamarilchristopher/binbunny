import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';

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

/**
 * Screen 5, Cleared. Reached only after iOS confirmed the delete, so the shred plays
 * only for photos that really went to Recently Deleted.
 */
export default function Cleared() {
  const params = useLocalSearchParams<{ count?: string; bytes?: string; packId?: string }>();
  const count = Number(params.count ?? 0);
  const bytes = params.bytes ? Number(params.bytes) : null;
  const [shredding, setShredding] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShredding(false), 1800);
    return () => clearTimeout(timer);
  }, []);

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
          <PrimaryButton label="Next pack" onPress={nextPack} />
          <SecondaryButton label="Share my numbers" icon={<ShareIcon />} onPress={shareNumbers} />
        </>
      }
    >
      <View style={styles.stage}>
        {!shredding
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
        <BinBunny state={shredding ? 'shredding' : 'full'} size={176} animate={shredding} />
      </View>
      <Text style={[type.display, styles.center]}>{formatCount(count)} shredded</Text>
      {bytes ? (
        <Text style={[type.bodySmall, styles.center]}>{formatBytes(bytes)} frees up when the bin empties.</Text>
      ) : null}
      <InfoBanner title="Want the space right now?">
        Open Photos, go to Recently Deleted, then tap Delete All. Otherwise iOS empties it in about 30 days.
      </InfoBanner>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stage: { height: 176, alignItems: 'center', justifyContent: 'center' },
  scrap: { position: 'absolute', borderWidth: 2, borderColor: colors.ink, borderRadius: 3 },
  center: { textAlign: 'center' },
});
