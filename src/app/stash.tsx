import { FlashList } from '@shopify/flash-list';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { BackButton } from '@/components/BackButton';
import { PrimaryButton, TextButton } from '@/components/Button';
import { InfoBanner } from '@/components/InfoBanner';
import { MissingModule } from '@/components/MissingModule';
import { PhotoTile } from '@/components/PhotoTile';
import { Screen } from '@/components/Screen';
import { type } from '@/components/typography';
import { logFromApp } from '@/features/debug/logStore';
import { hasFetch, photosModule, type Asset } from '@/features/photos/photos';
import { formatCount, photos } from '@/lib/format';
import { spacing } from '@/theme/theme';

const PAGE = 300;
const GAP = 6;

/**
 * The stash: every photo you kept, in a snack or in fetch, most recently kept first. Photos
 * here never show up in snacks or fetch again. Tick some and take them out, and they can.
 * Nothing is deleted from here.
 */
export default function Stash() {
  const { width } = useWindowDimensions();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [total, setTotal] = useState(0);
  const [complete, setComplete] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // Bumped to load the stash again after photos are taken out.
  const [version, setVersion] = useState(0);

  const module = hasFetch(photosModule) ? photosModule : null;

  useEffect(() => {
    if (!module) return;
    let cancelled = false;
    (async () => {
      const loaded: Asset[] = [];
      try {
        for (let offset = 0; ; offset += PAGE) {
          const page = await module.listKept(offset, PAGE);
          if (cancelled) return;
          loaded.push(...page.assets);
          setTotal(page.total);
          setAssets([...loaded]);
          if (page.assets.length < PAGE) break;
        }
        if (!cancelled) setComplete(true);
      } catch (error) {
        logFromApp('error', `Loading the stash failed: ${String(error)}`);
        if (!cancelled) setNotice('Bin Bunny couldn’t open the stash. Go back and try again.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [module, version]);

  const toggle = useCallback((assetId: string) => {
    setNotice(null);
    setPicked((current) => {
      const next = new Set(current);
      if (next.has(assetId)) next.delete(assetId);
      else next.add(assetId);
      return next;
    });
  }, []);

  if (!module) {
    return <MissingModule />;
  }

  const allPicked = assets.length > 0 && picked.size === assets.length;
  const toggleAll = () => setPicked(allPicked ? new Set() : new Set(assets.map((asset) => asset.id)));

  async function takeOut() {
    if (!module || picked.size === 0) return;
    setBusy(true);
    const ids = [...picked];
    try {
      // Clearing the keep is all it takes: the photo can show up in snacks and fetch again.
      for (const id of ids) {
        await module.setDecision(id, null);
      }
      setNotice(`${photos(ids.length)} taken out. ${ids.length === 1 ? 'It' : 'They'} can show up again in snacks and fetch.`);
    } catch (error) {
      logFromApp('error', `Taking photos out of the stash failed: ${String(error)}`);
      setNotice('Some photos are still in the stash. Try again in a moment.');
    }
    setPicked(new Set());
    setComplete(false);
    setVersion((current) => current + 1);
    setBusy(false);
  }

  const cellWidth = (width - spacing.screen * 2 + GAP) / 3;
  const tileSize = Math.floor(cellWidth - GAP);

  return (
    <Screen
      gap={10}
      footer={
        <>
          {notice ? <InfoBanner>{notice}</InfoBanner> : null}
          <PrimaryButton
            label={picked.size > 0 ? `Take ${formatCount(picked.size)} out of the stash` : 'Take out of the stash'}
            onPress={takeOut}
            busy={busy}
            disabled={picked.size === 0}
            accessibilityHint="Nothing is deleted. These photos can show up again in snacks and fetch."
          />
        </>
      }
    >
      <View style={styles.header}>
        <BackButton fallback="/report" />
        <Text style={[type.heading, styles.title]}>Your stash</Text>
        <TextButton label={allPicked ? 'Unselect all' : 'Select all'} onPress={toggleAll} disabled={assets.length === 0} />
      </View>
      <Text style={type.bodySmall}>
        {complete || total > 0 ? `${photos(total)} kept safe` : 'Opening the stash…'}
      </Text>
      <Text style={type.secondary}>
        Photos you keep, in a snack or in fetch, wait here and never show up again. Tick some to take them out.
      </Text>
      {complete && assets.length === 0 ? (
        <View style={styles.empty}>
          <Text style={[type.body, styles.center]}>Your stash is empty. Photos you keep land here.</Text>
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
  title: { flex: 1 },
  grid: { flex: 1, marginHorizontal: -GAP / 2 },
  gridContent: { paddingBottom: spacing.md },
  cell: { paddingHorizontal: GAP / 2, paddingBottom: GAP },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
