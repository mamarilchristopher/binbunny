import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { BackButton } from '@/components/BackButton';
import { PrimaryButton, TextButton } from '@/components/Button';
import { ShieldIcon } from '@/components/icons';
import { InfoBanner } from '@/components/InfoBanner';
import { MissingModule } from '@/components/MissingModule';
import { PhotoTile } from '@/components/PhotoTile';
import { Screen } from '@/components/Screen';
import { type } from '@/components/typography';
import { logFromApp } from '@/features/debug/logStore';
import { packInfo } from '@/features/packs/catalog';
import { photosModule, type Asset, type TrashStatus } from '@/features/photos/photos';
import { clearedBytes, clearPicks, getSession, recordClear } from '@/features/session/session';
import { formatBytes, formatCount, photos } from '@/lib/format';
import { spacing } from '@/theme/theme';

const PAGE = 300;
const GAP = 6;
const COLUMNS = 3;

const MESSAGES: Record<Exclude<TrashStatus, 'deleted'>, string> = {
  cancelled: 'Nothing was deleted. Your selection is still here.',
  timeout: 'iOS didn’t answer, so nothing changed here. Tap Feed to try again.',
  failed: 'Nothing was deleted. Try again in a moment.',
};

/** One picked snack's photos. A photo in two picked snacks shows once, in the first. */
type Section = { packId: string; assets: Asset[] };

/** A list item: a snack's name, or a row of up to three photos. */
type Item =
  | { kind: 'header'; key: string; name: string; count: number }
  | { kind: 'row'; key: string; assets: Asset[] };

/**
 * Review picked snacks together: every photo of every picked snack in one grid, grouped by
 * snack, all selected. Tap one to keep it. One Feed sends them all to iOS, which asks to
 * confirm, and they go to Recently Deleted. The same rails as a single snack's grid.
 */
export default function ReviewPicks() {
  const { width } = useWindowDimensions();
  // The picks as they were when this screen opened; ticking elsewhere doesn't change them.
  const [packIds] = useState(() => getSession().picked);

  const [sections, setSections] = useState<Section[]>([]);
  const [complete, setComplete] = useState(false);
  const [kept, setKept] = useState<Set<string>>(() => new Set());
  const [feeding, setFeeding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Load every photo of every picked snack, a page at a time, snack by snack.
  useEffect(() => {
    const module = photosModule;
    if (!module) return;
    let cancelled = false;
    (async () => {
      const seen = new Set<string>();
      const loaded: Section[] = [];
      try {
        for (const packId of packIds) {
          const section: Section = { packId, assets: [] };
          loaded.push(section);
          for (let offset = 0; ; offset += PAGE) {
            const page = await module.getPackAssets(packId, offset, PAGE);
            if (cancelled) return;
            for (const asset of page) {
              if (seen.has(asset.id)) continue;
              seen.add(asset.id);
              section.assets.push(asset);
            }
            setSections(loaded.map((s) => ({ ...s, assets: [...s.assets] })));
            if (page.length < PAGE) break;
          }
        }
        if (!cancelled) setComplete(true);
      } catch (error) {
        logFromApp('error', `Loading picked snacks failed: ${String(error)}`);
        if (!cancelled) setNotice('Bin Bunny couldn’t load your picks. Go back and try again.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [packIds]);

  const toggleKeep = useCallback((assetId: string) => {
    const module = photosModule;
    if (!module) return;
    setNotice(null);
    setKept((current) => {
      const next = new Set(current);
      const keep = !next.has(assetId);
      if (keep) next.add(assetId);
      else next.delete(assetId);
      module.setDecision(assetId, keep ? 'keep' : null).catch((error: unknown) => {
        logFromApp('error', `Saving a keep failed: ${String(error)}`);
      });
      return next;
    });
  }, []);

  const selectAll = useCallback(() => {
    const module = photosModule;
    if (!module) return;
    kept.forEach((assetId) => {
      module.setDecision(assetId, null).catch((error: unknown) => {
        logFromApp('error', `Clearing a keep failed: ${String(error)}`);
      });
    });
    setKept(new Set());
  }, [kept]);

  const assets = useMemo(() => sections.flatMap((section) => section.assets), [sections]);
  const selected = useMemo(() => assets.filter((asset) => !kept.has(asset.id)), [assets, kept]);
  const totalBytes = useMemo(() => assets.reduce((sum, asset) => sum + asset.bytes, 0), [assets]);
  const shown = sections.filter((section) => section.assets.length > 0);

  const items = useMemo(() => {
    const list: Item[] = [];
    for (const section of sections) {
      if (section.assets.length === 0) continue;
      list.push({
        kind: 'header',
        key: `h-${section.packId}`,
        name: packInfo(section.packId).name,
        count: section.assets.length,
      });
      for (let i = 0; i < section.assets.length; i += COLUMNS) {
        list.push({ kind: 'row', key: `r-${section.packId}-${i}`, assets: section.assets.slice(i, i + COLUMNS) });
      }
    }
    return list;
  }, [sections]);

  if (!photosModule) {
    return <MissingModule />;
  }
  const module = photosModule;

  async function feed() {
    if (selected.length === 0) return;
    setFeeding(true);
    setNotice(null);
    const ids = selected.map((asset) => asset.id);
    const selectedIds = new Set(ids);
    const bytes = selected.reduce((sum, asset) => sum + asset.bytes, 0);
    try {
      // The delete for picked snacks. iOS shows its own confirmation next.
      const result = await module.trashAssets(ids);
      logFromApp('info', `Feed ${ids.length} from ${shown.length} picked snacks: ${result.status}, ${result.count} deleted`);
      if (result.status === 'deleted') {
        recordClear(result.count, clearedBytes(bytes, ids.length, result.count), receiptLines(shown, selectedIds, result.count));
        clearPicks();
        router.replace({
          pathname: '/cleared',
          params: {
            count: String(result.count),
            // Bytes are exact only when every selected photo was deleted.
            bytes: result.count === ids.length ? String(bytes) : '',
          },
        });
        return;
      }
      setNotice(MESSAGES[result.status]);
    } catch (error) {
      logFromApp('error', `Feed failed: ${String(error)}`);
      setNotice(MESSAGES.failed);
    }
    setFeeding(false);
  }

  const cellWidth = (width - spacing.screen * 2 + GAP) / COLUMNS;
  const tileSize = Math.floor(cellWidth - GAP);
  const snacks = `${formatCount(shown.length)} ${shown.length === 1 ? 'snack' : 'snacks'}`;
  const meta = `${photos(assets.length)}, ${formatBytes(totalBytes)}, from ${snacks}`;

  return (
    <Screen
      gap={10}
      footer={
        <>
          {notice ? <InfoBanner>{notice}</InfoBanner> : null}
          <Text style={[type.strong, styles.center]}>
            {formatCount(selected.length)} selected, {formatCount(kept.size)} kept. Tap a photo to keep it.
          </Text>
          <PrimaryButton
            label={`Feed ${formatCount(selected.length)} to Bin Bunny`}
            onPress={feed}
            busy={feeding}
            disabled={!complete || selected.length === 0}
            accessibilityHint="iOS asks you to confirm. Photos go to Recently Deleted."
          />
        </>
      }
    >
      <View style={styles.header}>
        <BackButton fallback="/report" />
        <Text style={[type.heading, styles.title]} numberOfLines={1}>
          Your picks
        </Text>
        <TextButton label="Select all" onPress={selectAll} disabled={kept.size === 0} />
      </View>
      <Text style={type.bodySmall}>{complete ? meta : `Loading… ${photos(assets.length)}`}</Text>
      <InfoBanner icon={<ShieldIcon />}>Faces, favourites and albums are skipped</InfoBanner>
      {complete && assets.length === 0 ? (
        <View style={styles.empty}>
          <Text style={[type.body, styles.center]}>These snacks are all gone.</Text>
        </View>
      ) : (
        <View style={styles.grid}>
          <FlashList
            data={items}
            keyExtractor={(item) => item.key}
            getItemType={(item) => item.kind}
            extraData={kept}
            contentContainerStyle={styles.gridContent}
            renderItem={({ item }) =>
              item.kind === 'header' ? (
                <View style={styles.sectionHeader} accessibilityRole="header">
                  <Text style={[type.rowTitle, styles.sectionName]} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={type.secondary}>{photos(item.count)}</Text>
                </View>
              ) : (
                <View style={styles.row}>
                  {item.assets.map((asset) => (
                    <View key={asset.id} style={[styles.cell, { width: cellWidth }]}>
                      <PhotoTile
                        id={asset.id}
                        size={tileSize}
                        selectable
                        kept={kept.has(asset.id)}
                        onToggle={toggleKeep}
                      />
                    </View>
                  ))}
                </View>
              )
            }
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1 },
  grid: { flex: 1, marginHorizontal: -GAP / 2 },
  gridContent: { paddingBottom: spacing.md },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    paddingHorizontal: GAP / 2,
    paddingTop: 10,
    paddingBottom: 6,
  },
  sectionName: { flexShrink: 1 },
  row: { flexDirection: 'row' },
  cell: { paddingHorizontal: GAP / 2, paddingBottom: GAP },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});

/**
 * Receipt lines for a picked run: one per snack, with the photos fed from it. iOS deletes all
 * or none, so when fewer went than were sent (some had already left the library), the run
 * shows as one line rather than guessing which snack they came from.
 */
function receiptLines(sections: Section[], selectedIds: Set<string>, deleted: number) {
  const lines = sections
    .map((section) => ({
      key: `pack:${section.packId}`,
      label: packInfo(section.packId).name,
      count: section.assets.filter((asset) => selectedIds.has(asset.id)).length,
    }))
    .filter((line) => line.count > 0);
  const sent = lines.reduce((sum, line) => sum + line.count, 0);
  return sent === deleted ? lines : [{ key: 'picks', label: 'Picked snacks', count: deleted }];
}
