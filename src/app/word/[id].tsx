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
import { hasSearch, photosModule, type Asset, type TrashStatus } from '@/features/photos/photos';
import { wordById } from '@/features/search/words';
import { clearedBytes, recordClear } from '@/features/session/session';
import { formatBytes, formatCount, photos } from '@/lib/format';
import { border, colors, radius, spacing } from '@/theme/theme';

const PAGE = 300;
const GAP = 6;

const MESSAGES: Record<Exclude<TrashStatus, 'deleted'>, string> = {
  cancelled: 'Nothing was deleted. Your selection is still here.',
  timeout: 'iOS didn’t answer, so nothing changed here. Tap Feed to try again.',
  failed: 'Nothing was deleted. Try again in a moment.',
};

/**
 * Photos for one word. Unlike a pack, a word can find photos someone wants to keep, so
 * nothing starts selected: tap the ones to clear, or Select all. Leaving a photo out saves
 * nothing, so it can show up again.
 */
export default function WordResults() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const wordId = String(id);
  const word = useMemo(() => wordById(wordId), [wordId]);
  const { width } = useWindowDimensions();

  const [assets, setAssets] = useState<Asset[]>([]);
  const [complete, setComplete] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const [feeding, setFeeding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const module = photosModule;
    if (!hasSearch(module) || !word) return;
    let cancelled = false;
    (async () => {
      const loaded: Asset[] = [];
      try {
        for (let offset = 0; ; offset += PAGE) {
          const page = await module.getSearchAssets(word.query, offset, PAGE);
          if (cancelled) return;
          loaded.push(...page);
          setAssets([...loaded]);
          if (page.length < PAGE) break;
        }
        if (!cancelled) setComplete(true);
      } catch (error) {
        logFromApp('error', `Loading word ${wordId} failed: ${String(error)}`);
        if (!cancelled) setNotice('Bin Bunny couldn’t load these photos. Go back and try again.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [word, wordId]);

  const toggle = useCallback((assetId: string) => {
    setNotice(null);
    setPicked((current) => {
      const next = new Set(current);
      if (next.has(assetId)) next.delete(assetId);
      else next.add(assetId);
      return next;
    });
  }, []);

  const allPicked = assets.length > 0 && picked.size === assets.length;
  const toggleAll = useCallback(() => {
    setNotice(null);
    setPicked(allPicked ? new Set() : new Set(assets.map((asset) => asset.id)));
  }, [allPicked, assets]);

  const selected = useMemo(() => assets.filter((asset) => picked.has(asset.id)), [assets, picked]);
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
      logFromApp('info', `Feed ${ids.length} from word ${wordId}: ${result.status}, ${result.count} deleted`);
      if (result.status === 'deleted') {
        recordClear(result.count, clearedBytes(bytes, ids.length, result.count), [
          { key: `word:${wordId}`, label: word ? `Search: ${word.name}` : 'Word search', count: result.count },
        ]);
        router.replace({
          pathname: '/cleared',
          params: {
            count: String(result.count),
            bytes: result.count === ids.length ? String(bytes) : '',
            wordId,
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
            {selected.length === 0
              ? 'Tap the photos you want Bin Bunny to munch.'
              : `${formatCount(selected.length)} of ${formatCount(assets.length)} selected.`}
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
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back" style={styles.back}>
          <ChevronLeftIcon />
        </Pressable>
        <Text style={[type.heading, styles.title]} numberOfLines={2}>
          {word?.name ?? 'Unknown word'}
        </Text>
        <TextButton
          label={allPicked ? 'Select none' : 'Select all'}
          onPress={toggleAll}
          disabled={!complete || assets.length === 0}
        />
      </View>
      <Text style={type.bodySmall}>{complete ? meta : `Loading… ${photos(assets.length)}`}</Text>
      <InfoBanner icon={<ShieldIcon />}>Faces, favourites, albums and the last week are skipped</InfoBanner>
      {!word || (complete && assets.length === 0) ? (
        <View style={styles.empty}>
          <Text style={[type.body, styles.center]}>
            {word ? 'No photos for this word right now.' : 'Bin Bunny doesn’t know this word.'}
          </Text>
        </View>
      ) : (
        <View style={styles.grid}>
          <FlashList
            data={assets}
            numColumns={3}
            keyExtractor={(asset) => asset.id}
            extraData={picked}
            contentContainerStyle={styles.gridContent}
            renderItem={({ item }) => (
              <View style={[styles.cell, { width: cellWidth }]}>
                <PhotoTile
                  id={item.id}
                  size={tileSize}
                  selectable
                  unselected="plain"
                  kept={!picked.has(item.id)}
                  onToggle={toggle}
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
});
