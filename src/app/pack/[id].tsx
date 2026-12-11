import { FlashList } from '@shopify/flash-list';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { PrimaryButton, TextButton } from '@/components/Button';
import { ChevronLeftIcon, ShieldIcon } from '@/components/icons';
import { InfoBanner } from '@/components/InfoBanner';
import { MissingModule } from '@/components/MissingModule';
import { PhotoTile } from '@/components/PhotoTile';
import { Screen } from '@/components/Screen';
import { type } from '@/components/typography';
import { logFromApp } from '@/features/debug/logStore';
import { packInfo } from '@/features/packs/catalog';
import { photosModule, type Asset, type TrashStatus } from '@/features/photos/photos';
import { clearedBytes, packQueue, recordClear, skipPack } from '@/features/session/session';
import { formatBytes, formatCount, photos } from '@/lib/format';
import { border, colors, radius, spacing } from '@/theme/theme';

const PAGE = 300;
const GAP = 6;

const MESSAGES: Record<Exclude<TrashStatus, 'deleted'>, string> = {
  cancelled: 'Nothing was deleted. Your selection is still here.',
  timeout: 'iOS didn’t answer, so nothing changed here. Tap Feed to try again.',
  failed: 'Nothing was deleted. Try again in a moment.',
};

/** Screen 4, Review a snack (a pack in code): every photo starts selected. Tap one to keep it. */
export default function ReviewPack() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const packId = String(id);
  const info = packInfo(packId);
  const { width } = useWindowDimensions();

  const [assets, setAssets] = useState<Asset[]>([]);
  const [complete, setComplete] = useState(false);
  const [kept, setKept] = useState<Set<string>>(() => new Set());
  const [feeding, setFeeding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Load every photo in the pack, a page at a time.
  useEffect(() => {
    const module = photosModule;
    if (!module) return;
    let cancelled = false;
    (async () => {
      const loaded: Asset[] = [];
      try {
        for (let offset = 0; ; offset += PAGE) {
          const page = await module.getPackAssets(packId, offset, PAGE);
          if (cancelled) return;
          loaded.push(...page);
          setAssets([...loaded]);
          if (page.length < PAGE) break;
        }
        if (!cancelled) setComplete(true);
      } catch (error) {
        logFromApp('error', `Loading pack ${packId} failed: ${String(error)}`);
        if (!cancelled) setNotice('Bin Bunny couldn’t load this snack. Go back and try again.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [packId]);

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

  if (!photosModule) {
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
      logFromApp('info', `Feed ${ids.length}: ${result.status}, ${result.count} deleted`);
      if (result.status === 'deleted') {
        recordClear(result.count, clearedBytes(bytes, ids.length, result.count));
        router.replace({
          pathname: '/cleared',
          params: {
            count: String(result.count),
            // Bytes are exact only when every selected photo was deleted.
            bytes: result.count === ids.length ? String(bytes) : '',
            packId,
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

  /** Moves this snack to the back of the queue and opens the next one. */
  async function skip() {
    skipPack(packId);
    const packs = await module.getPacks().catch(() => []);
    const next = packQueue(packs, packId)[0];
    if (next) {
      router.replace({ pathname: '/pack/[id]', params: { id: next.id } });
    } else {
      router.replace('/report');
    }
  }

  const cellWidth = (width - spacing.screen * 2 + GAP) / 3;
  const tileSize = Math.floor(cellWidth - GAP);
  const metaParts = [photos(assets.length), formatBytes(totalBytes)];
  if (info.ageLabel) metaParts.push(info.ageLabel);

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
          <View style={styles.skip}>
            <TextButton label="Skip this snack" onPress={skip} disabled={feeding} />
          </View>
        </>
      }
    >
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Back"
          style={styles.back}
        >
          <ChevronLeftIcon />
        </Pressable>
        <Text style={[type.heading, styles.title]} numberOfLines={2}>
          {info.name}
        </Text>
        <TextButton label="Select all" onPress={selectAll} disabled={kept.size === 0} />
      </View>
      <Text style={type.bodySmall}>{complete ? metaParts.join(', ') : `Loading… ${metaParts[0]}`}</Text>
      <InfoBanner icon={<ShieldIcon />}>Faces, favourites and albums are skipped</InfoBanner>
      {complete && assets.length === 0 ? (
        <View style={styles.empty}>
          <Text style={[type.body, styles.center]}>This snack is all gone.</Text>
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
                <PhotoTile
                  id={item.id}
                  size={tileSize}
                  selectable
                  kept={kept.has(item.id)}
                  onToggle={toggleKeep}
                />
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
  gridContent: { paddingBottom: spacing.md },
  cell: { paddingHorizontal: GAP / 2, paddingBottom: GAP },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  skip: { alignItems: 'center', marginTop: -8 },
});
