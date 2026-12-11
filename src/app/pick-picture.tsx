import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { BackButton } from '@/components/BackButton';
import { MissingModule } from '@/components/MissingModule';
import { PhotoTile } from '@/components/PhotoTile';
import { Screen } from '@/components/Screen';
import { type } from '@/components/typography';
import { logFromApp } from '@/features/debug/logStore';
import { hasProfilePhoto, photosModule, type Asset } from '@/features/photos/photos';
import { spacing } from '@/theme/theme';

const PAGE = 120;
const GAP = 4;
const COLUMNS = 4;

/**
 * Picks the picture for the haul card from the person's own photos, newest first. Only the
 * photo's id is saved, on the phone; the picture is not copied or sent anywhere.
 */
export default function PickPicture() {
  const { width } = useWindowDimensions();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [complete, setComplete] = useState(false);
  const [saving, setSaving] = useState(false);
  const loading = useRef(false);

  useEffect(() => {
    const module = photosModule;
    if (!module) return;
    let cancelled = false;
    module
      .listAssets(0, PAGE)
      .then((page) => {
        if (cancelled) return;
        setAssets(page);
        if (page.length < PAGE) setComplete(true);
      })
      .catch((error: unknown) => {
        logFromApp('error', `Listing photos for the card picture failed: ${String(error)}`);
        if (!cancelled) setComplete(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  /** Later pages, as the grid scrolls. */
  const loadMore = useCallback(async () => {
    const module = photosModule;
    if (!module || loading.current || complete || assets.length === 0) return;
    loading.current = true;
    try {
      const page = await module.listAssets(assets.length, PAGE);
      setAssets((current) => [...current, ...page]);
      if (page.length < PAGE) setComplete(true);
    } catch (error) {
      logFromApp('error', `Listing photos for the card picture failed: ${String(error)}`);
      setComplete(true);
    }
    loading.current = false;
  }, [assets.length, complete]);

  if (!hasProfilePhoto(photosModule)) {
    return <MissingModule />;
  }
  const module = photosModule;

  async function pick(id: string) {
    if (saving) return;
    setSaving(true);
    try {
      await module.setProfilePhoto(id);
      router.back();
    } catch (error) {
      logFromApp('error', `Saving the card picture failed: ${String(error)}`);
      setSaving(false);
    }
  }

  const cellWidth = (width - spacing.screen * 2 + GAP) / COLUMNS;
  const tileSize = Math.floor(cellWidth - GAP);

  return (
    <Screen gap={10}>
      <View style={styles.header}>
        <BackButton fallback="/haul-card" />
        <Text style={[type.heading, styles.title]}>Pick your picture</Text>
      </View>
      <Text style={type.bodySmall}>
        It goes on your haul card. I only remember which photo it is; it stays in Photos and nothing is uploaded.
      </Text>
      <View style={styles.grid}>
        <FlashList
          data={assets}
          numColumns={COLUMNS}
          keyExtractor={(asset) => asset.id}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => pick(item.id)}
              accessibilityRole="button"
              accessibilityLabel="Use this photo as my picture"
              disabled={saving}
              style={({ pressed }) => [styles.cell, { width: cellWidth }, pressed && styles.pressed]}
            >
              <PhotoTile id={item.id} size={tileSize} />
            </Pressable>
          )}
          ListEmptyComponent={
            complete ? <Text style={type.bodySmall}>No photos I can see yet.</Text> : null
          }
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { flex: 1 },
  grid: { flex: 1, marginHorizontal: -GAP / 2 },
  cell: { paddingHorizontal: GAP / 2, paddingBottom: GAP },
  pressed: { opacity: 0.7 },
});
