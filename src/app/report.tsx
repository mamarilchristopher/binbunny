import { router } from 'expo-router';
import { Share, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton, SecondaryButton, TextButton } from '@/components/Button';
import { ShareIcon } from '@/components/icons';
import { InfoBanner } from '@/components/InfoBanner';
import { MissingModule } from '@/components/MissingModule';
import { PackRow } from '@/components/PackRow';
import { Screen } from '@/components/Screen';
import { SpeechBubble } from '@/components/SpeechBubble';
import { type } from '@/components/typography';
import { usePacks } from '@/features/packs/usePacks';
import { photosModule, type Pack } from '@/features/photos/photos';
import { useScanState } from '@/features/scan/useScanState';
import { formatBytes, formatCount } from '@/lib/format';
import { canvas } from '@/theme/extras';
import { colors, fonts } from '@/theme/theme';

/** Screen 2, Junk report: total junk, the five biggest packs, and every other pack. */
export default function Report() {
  const scan = useScanState();
  const { packs, totalCount, totalBytes, loading } = usePacks();

  if (!photosModule) {
    return <MissingModule />;
  }

  const biggest = packs.slice(0, 5);
  const rest = packs.slice(5);
  const openPack = (pack: Pack) => router.push({ pathname: '/pack/[id]', params: { id: pack.id } });

  async function shareNumbers() {
    // Numbers only. Never a photo.
    await Share.share({
      message: `Bin Bunny found ${formatCount(totalCount)} junk photos in my library, in ${packs.length} packs.`,
    });
  }

  return (
    <Screen
      scroll
      footer={
        <>
          <PrimaryButton
            label="Start cleaning"
            onPress={() => biggest[0] && openPack(biggest[0])}
            disabled={biggest.length === 0}
          />
          <SecondaryButton
            label="Share my numbers"
            icon={<ShareIcon />}
            onPress={shareNumbers}
            disabled={totalCount === 0}
          />
          <Text style={[type.caption, styles.center]}>Numbers only. Sharing never includes a photo.</Text>
        </>
      }
    >
      <SpeechBubble
        state={totalCount > 0 ? 'hungry' : 'idle'}
        text={
          totalCount > 0
            ? `I sniffed through ${formatCount(scan.scanned)} photos. Here is the junk.`
            : loading
              ? 'Counting the junk…'
              : 'I found no junk yet. Nice and tidy.'
        }
      />
      <Text style={type.title}>Your junk report</Text>
      {!scan.done && scan.total > 0 ? (
        <InfoBanner>
          {`Still sniffing: ${formatCount(scan.scanned)} of ${formatCount(scan.total)} checked. Packs grow as I go.`}
        </InfoBanner>
      ) : null}
      <View style={styles.totalCard} accessible accessibilityLabel={`${formatCount(totalCount)} photos look like junk`}>
        <Text style={styles.totalNumber}>{formatCount(totalCount)}</Text>
        <Text style={styles.totalLabel}>photos look like junk</Text>
        <Text style={type.onInkMuted}>
          About {formatBytes(totalBytes)} across {packs.length} {packs.length === 1 ? 'pack' : 'packs'}
        </Text>
      </View>

      {biggest.length > 0 ? (
        <>
          <Text style={[type.sectionLabel, styles.section]}>
            {biggest.length === 5 ? 'Five biggest packs' : 'Packs'}
          </Text>
          <View style={styles.list}>
            {biggest.map((pack) => (
              <PackRow key={pack.id} pack={pack} onPress={openPack} />
            ))}
          </View>
        </>
      ) : null}

      {rest.length > 0 ? (
        <>
          <Text style={[type.sectionLabel, styles.section]}>Everything else I found</Text>
          <View style={styles.list}>
            {rest.map((pack) => (
              <PackRow key={pack.id} pack={pack} onPress={openPack} />
            ))}
          </View>
        </>
      ) : null}

      {!scan.done ? (
        <TextButton label="Watch the scan" onPress={() => router.push('/scan')} />
      ) : null}
      {__DEV__ ? <TextButton label="Dev tools" onPress={() => router.push('/debug')} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  totalCard: {
    backgroundColor: colors.ink,
    borderRadius: canvas.radiusTotalCard,
    paddingVertical: 18,
    paddingHorizontal: 20,
    gap: 2,
  },
  totalNumber: { fontFamily: fonts.heading, fontSize: 60, lineHeight: 64, color: colors.blush },
  totalLabel: { fontFamily: fonts.bodyBold, fontSize: 17, color: colors.cream },
  section: { marginTop: 4 },
  list: { gap: 8 },
});
