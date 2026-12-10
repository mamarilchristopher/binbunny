import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { ChevronLeftIcon } from '@/components/icons';
import { MissingModule } from '@/components/MissingModule';
import { PhotoTile } from '@/components/PhotoTile';
import { Screen } from '@/components/Screen';
import { type } from '@/components/typography';
import { logFromApp } from '@/features/debug/logStore';
import { photosModule, type Asset, type LibrarySummary } from '@/features/photos/photos';
import { formatCount } from '@/lib/format';
import { border, colors, radius, spacing } from '@/theme/theme';

const NEWEST = 500;
const PAGE = 100;
const GAP = 4;
const COLUMNS = 4;

/** M1 check: the photo count and a smooth grid of the newest 500 photos. */
export default function Library() {
  const { width } = useWindowDimensions();
  const [summary, setSummary] = useState<LibrarySummary | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loadMs, setLoadMs] = useState<number | null>(null);

  useEffect(() => {
    const module = photosModule;
    if (!module) return;
    let cancelled = false;
    (async () => {
      const started = Date.now();
      try {
        const libSummary = await module.getLibrarySummary();
        if (cancelled) return;
        setSummary(libSummary);
        const loaded: Asset[] = [];
        for (let offset = 0; offset < NEWEST; offset += PAGE) {
          const page = await module.listAssets(offset, Math.min(PAGE, NEWEST - offset));
          if (cancelled) return;
          loaded.push(...page);
          setAssets([...loaded]);
          if (page.length < PAGE) break;
        }
        const ms = Date.now() - started;
        setLoadMs(ms);
        logFromApp('info', `Library grid: ${loaded.length} photos listed in ${ms} ms`);
      } catch (error) {
        logFromApp('error', `Listing photos failed: ${String(error)}`);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!photosModule) {
    return <MissingModule />;
  }

  const cellWidth = (width - spacing.screen * 2 + GAP) / COLUMNS;
  const tileSize = Math.floor(cellWidth - GAP);

  return (
    <Screen gap={10}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back" style={styles.back}>
          <ChevronLeftIcon />
        </Pressable>
        <Text style={[type.heading, styles.title]}>Your photos</Text>
      </View>
      <Text style={type.bodySmall}>
        {summary
          ? `${formatCount(summary.photos)} photos, ${formatCount(summary.screenshots)} screenshots. Newest ${formatCount(assets.length)} below.`
          : 'Counting…'}
        {loadMs !== null ? ` Listed in ${formatCount(loadMs)} ms.` : ''}
      </Text>
      <View style={styles.grid}>
        <FlashList
          data={assets}
          numColumns={COLUMNS}
          keyExtractor={(asset) => asset.id}
          renderItem={({ item }) => (
            <View style={[styles.cell, { width: cellWidth }]}>
              <PhotoTile id={item.id} size={tileSize} />
            </View>
          )}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  back: {
    width: 44,
    height: 44,
    borderRadius: radius.row,
    backgroundColor: colors.paper,
    borderWidth: border.width,
    borderColor: border.color,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { flex: 1 },
  grid: { flex: 1, marginHorizontal: -GAP / 2 },
  cell: { paddingHorizontal: GAP / 2, paddingBottom: GAP },
});
