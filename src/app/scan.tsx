import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BinBunny } from '@/components/BinBunny';
import { PrimaryButton } from '@/components/Button';
import { InfoBanner } from '@/components/InfoBanner';
import { MissingModule } from '@/components/MissingModule';
import { Screen } from '@/components/Screen';
import { type } from '@/components/typography';
import { packInfo } from '@/features/packs/catalog';
import { usePacks } from '@/features/packs/usePacks';
import { photosModule } from '@/features/photos/photos';
import { useScanState } from '@/features/scan/useScanState';
import { formatCount } from '@/lib/format';
import { border, colors, fonts, radius } from '@/theme/theme';

/** Scan: live counters while Bin Bunny looks through the library. Safe to leave and return. */
export default function Scan() {
  const scan = useScanState();
  const { packs, totalCount } = usePacks();
  const limited = photosModule?.getAccess() === 'limited';

  useEffect(() => {
    photosModule?.startScan();
  }, []);

  if (!photosModule) {
    return <MissingModule />;
  }

  const progress = scan.total > 0 ? Math.min(1, scan.scanned / scan.total) : 0;
  const headline = scan.done ? 'All sniffed' : 'Sniffing through your photos';

  return (
    <Screen
      scroll
      footer={
        <PrimaryButton
          label={scan.done ? 'See the report' : 'See what I found'}
          onPress={() => router.replace('/report')}
          disabled={totalCount === 0 && !scan.done}
        />
      }
    >
      <View style={styles.mascot}>
        <BinBunny state={scan.done ? 'hungry' : 'sniffing'} size={160} animate={!scan.done} />
      </View>
      <Text style={[type.title, styles.center]}>{headline}</Text>
      <Text style={[type.body, styles.center]} accessibilityLiveRegion="polite">
        {scan.total > 0
          ? `${formatCount(scan.scanned)} of ${formatCount(scan.total)} photos checked`
          : 'Counting your photos'}
      </Text>
      <View
        style={styles.track}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
      >
        <View style={[styles.fill, { width: `${progress * 100}%` }]} />
      </View>
      {limited ? (
        <InfoBanner>Bin Bunny can only see the photos you picked. You can change this in Settings.</InfoBanner>
      ) : null}

      <Text style={[type.sectionLabel, styles.section]}>Packs so far</Text>
      {packs.length === 0 ? (
        <Text style={type.secondary}>Nothing yet. Screenshots show up first.</Text>
      ) : (
        <View style={styles.list}>
          {packs.map((pack) => (
            <View key={pack.id} style={styles.packRow}>
              <Text style={type.rowTitle}>{packInfo(pack.id).name}</Text>
              <Text style={type.number}>{formatCount(pack.count)}</Text>
            </View>
          ))}
        </View>
      )}
      <Text style={[type.caption, styles.center, styles.note]}>
        You can leave. I’ll pick up where I stopped.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  mascot: { alignItems: 'center' },
  center: { textAlign: 'center' },
  track: {
    height: 14,
    borderRadius: 7,
    borderWidth: border.width,
    borderColor: border.color,
    backgroundColor: colors.paper,
    overflow: 'hidden',
  },
  fill: { height: '100%', backgroundColor: colors.carrot },
  section: { marginTop: 8 },
  list: { gap: 6 },
  packRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.paper,
    borderWidth: border.width,
    borderColor: colors.sandLine,
    borderRadius: radius.row,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  note: { marginTop: 8, fontFamily: fonts.body },
});
