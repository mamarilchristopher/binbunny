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
import { CARROT_QUERY, CARROT_RECEIPT_KEY, CARROT_SNACK_NAME } from '@/features/carrots/carrots';
import { logFromApp } from '@/features/debug/logStore';
import { hasSearch, photosModule, type Asset, type TrashStatus } from '@/features/photos/photos';
import { clearedBytes, recordClear } from '@/features/session/session';
import { formatBytes, formatCount, photos } from '@/lib/format';
import { spacing } from '@/theme/theme';

const PAGE = 300;
const GAP = 6;

const MESSAGES: Record<Exclude<TrashStatus, 'deleted'>, string> = {
  cancelled: 'Nothing was deleted. Your selection is still here.',
  timeout: 'iOS didn’t answer, so nothing changed here. Tap Feed to try again.',
  failed: 'Nothing was deleted. Try again in a moment.',
};

/**
 * Review the Carrot snack (the carrot easter egg, decision 80). Works like any snack: every photo
 * starts selected and a tap keeps one, which puts it in the stash so it doesn't come back. Feeding
 * goes through iOS's own confirmation, and Cleared plays the carrot feast.
 */
export default function ReviewCarrots() {
  const { width } = useWindowDimensions();

  const [assets, setAssets] = useState<Asset[]>([]);
  const [complete, setComplete] = useState(false);
  const [kept, setKept] = useState<Set<string>>(() => new Set());
  const [feeding, setFeeding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Load every carrot photo, a page at a time.
  useEffect(() => {
    const module = photosModule;
    if (!hasSearch(module)) return;
    let cancelled = false;
    (async () => {
      const loaded: Asset[] = [];
      try {
        for (let offset = 0; ; offset += PAGE) {
          const page = await module.getSearchAssets(CARROT_QUERY, offset, PAGE);
          if (cancelled) return;
          loaded.push(...page);
          setAssets([...loaded]);
          if (page.length < PAGE) break;
        }
        if (!cancelled) setComplete(true);
      } catch (error) {
        logFromApp('error', `Loading the carrot snack failed: ${String(error)}`);
        if (!cancelled) setNotice('Bin Bunny couldn’t load this snack. Go back and try again.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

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

  const selected = useMemo(() => assets.filter((asset) => !kept.has(asset.id)), [assets, kept]);
  const totalBytes = useMemo(() => assets.reduce((sum, asset) => sum + asset.bytes, 0), [assets]);

  if (!hasSearch(photosModule)) {
    return <MissingModule />;
  }
  const module = photosModule;

  async function feed() {
    if (selected.length === 0) return;
    setFeeding(true);
    setNotice(null);
    const ids = selected.map((asset) => asset.id);
    const bytes = selected.reduce((sum, asset) => sum + asset.bytes, 0);
    try {
      // The only delete in the app. iOS shows its own confirmation next.
      const result = await module.trashAssets(ids);
      logFromApp('info', `Feed ${ids.length} carrots: ${result.status}, ${result.count} deleted`);
      if (result.status === 'deleted') {
        recordClear(result.count, clearedBytes(bytes, ids.length, result.count), [
          { key: CARROT_RECEIPT_KEY, label: CARROT_SNACK_NAME, count: result.count },
        ]);
        router.replace({
          pathname: '/cleared',
          params: {
            count: String(result.count),
            // Bytes are exact only when every selected photo was deleted.
            bytes: result.count === ids.length ? String(bytes) : '',
            carrots: '1',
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

  const cellWidth = (width - spacing.screen * 2 + GAP) / 3;
  const tileSize = Math.floor(cellWidth - GAP);
  const meta = `${photos(assets.length)}, ${formatBytes(totalBytes)}`;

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
        <Text style={[type.heading, styles.title]} numberOfLines={2}>
          {CARROT_SNACK_NAME}
        </Text>
        <TextButton label="Select all" onPress={selectAll} disabled={kept.size === 0} />
      </View>
      <Text style={type.bodySmall}>{complete ? meta : `Loading… ${photos(assets.length)}`}</Text>
      <InfoBanner icon={<ShieldIcon />}>Faces, favourites, albums and the last week are skipped</InfoBanner>
      {complete && assets.length === 0 ? (
        <View style={styles.empty}>
          <Text style={[type.body, styles.center]}>No carrots left. Bin Bunny ate them all.</Text>
        </View>
      ) : (
        <View style={styles.grid}>
          <FlashList
            data={assets}
            numColumns={3}
            keyExtractor={(asset) => asset.id}
            extraData={kept}
            contentContainerStyle={styles.gridContent}
            renderItem={({ item }) => (
              <View style={[styles.cell, { width: cellWidth }]}>
                <PhotoTile id={item.id} size={tileSize} selectable kept={kept.has(item.id)} onToggle={toggleKeep} />
              </View>
            )}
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
  cell: { paddingHorizontal: GAP / 2, paddingBottom: GAP },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
