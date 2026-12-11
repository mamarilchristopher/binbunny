import { router, useCanGoBack } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BackButton } from '@/components/BackButton';
import { BinBunny } from '@/components/BinBunny';
import { PrimaryButton, TextButton } from '@/components/Button';
import { ChevronRightIcon } from '@/components/icons';
import { InfoBanner } from '@/components/InfoBanner';
import { MissingModule } from '@/components/MissingModule';
import { PickCircle } from '@/components/PickCircle';
import { Screen } from '@/components/Screen';
import { type } from '@/components/typography';
import { packInfo } from '@/features/packs/catalog';
import { usePacks } from '@/features/packs/usePacks';
import { photosModule, type Pack } from '@/features/photos/photos';
import { useScanState } from '@/features/scan/useScanState';
import { usePicks } from '@/features/session/usePicks';
import { formatCount, photos } from '@/lib/format';
import { border, colors, fonts, radius } from '@/theme/theme';

/**
 * Scan: live counters while Bin Bunny looks through the library. Safe to leave and return.
 * Each snack opens with a tap, or can be ticked (or Select all) to review the picks together.
 */
export default function Scan() {
  const scan = useScanState();
  const { packs, totalCount } = usePacks();
  const picks = usePicks(packs);
  const canGoBack = useCanGoBack();
  const limited = photosModule?.getAccess() === 'limited';

  useEffect(() => {
    photosModule?.startScan();
  }, []);

  if (!photosModule) {
    return <MissingModule />;
  }

  const progress = scan.total > 0 ? Math.min(1, scan.scanned / scan.total) : 0;
  const headline = scan.done ? 'Done rummaging' : 'Rummaging through your photos';
  const haulLabel = scan.done ? 'See the haul' : 'See what I dug up';
  const seeHaul = () => router.replace('/report');
  const openPack = (pack: Pack) => router.push({ pathname: '/pack/[id]', params: { id: pack.id } });

  return (
    <Screen
      scroll
      footer={
        picks.count > 0 ? (
          <>
            <PrimaryButton
              label={picks.label}
              onPress={picks.open}
              accessibilityHint="Opens your picked snacks together for review"
            />
            <TextButton label={haulLabel} onPress={seeHaul} />
          </>
        ) : (
          <PrimaryButton label={haulLabel} onPress={seeHaul} disabled={totalCount === 0 && !scan.done} />
        )
      }
    >
      {/* Reached from the haul with "Watch me rummage"; the first scan has nothing behind it. */}
      {canGoBack ? <BackButton /> : null}
      <View style={styles.mascot}>
        <BinBunny state={scan.done ? 'hungry' : 'rummaging'} size={160} />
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

      <View style={styles.sectionRow}>
        <Text style={type.sectionLabel}>Snacks so far</Text>
        {picks.canPick ? (
          <TextButton label={picks.allPicked ? 'Unselect all' : 'Select all'} onPress={picks.toggleAll} />
        ) : null}
      </View>
      {packs.length === 0 ? (
        <Text style={type.secondary}>Nothing yet. Screenshots show up first.</Text>
      ) : (
        <>
          <Text style={type.secondary}>Tap a snack to open it, or tick a few to munch them together.</Text>
          <View style={styles.list}>
            {packs.map((pack) => {
              const name = packInfo(pack.id).name;
              return (
                <View key={pack.id} style={styles.packRow}>
                  <PickCircle name={name} picked={picks.isPicked(pack.id)} onToggle={() => picks.toggle(pack.id)} />
                  <Pressable
                    onPress={() => openPack(pack)}
                    accessibilityRole="button"
                    accessibilityLabel={`${name}, ${photos(pack.count)}`}
                    accessibilityHint="Opens the snack to review it"
                    style={({ pressed }) => [styles.packOpen, pressed && styles.pressed]}
                  >
                    <Text style={[type.rowTitle, styles.packName]}>{name}</Text>
                    <Text style={type.number}>{formatCount(pack.count)}</Text>
                    <ChevronRightIcon size={18} />
                  </Pressable>
                </View>
              );
            })}
          </View>
        </>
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
  sectionRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  list: { gap: 6 },
  packRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.paper,
    borderWidth: border.width,
    borderColor: colors.sandLine,
    borderRadius: radius.row,
    paddingLeft: 12,
  },
  // The whole row past the tick opens the snack; 48 pt tall for an easy tap.
  packOpen: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    paddingRight: 12,
  },
  packName: { flex: 1 },
  pressed: { opacity: 0.6 },
  note: { marginTop: 8, fontFamily: fonts.body },
});
