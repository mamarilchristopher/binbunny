import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';

import { BackButton } from '@/components/BackButton';
import { PrimaryButton, SecondaryButton, TextButton } from '@/components/Button';
import { CarrotSnackCard } from '@/components/CarrotSnackCard';
import { ChevronRightIcon, SearchIcon, ShareIcon } from '@/components/icons';
import { InfoBanner } from '@/components/InfoBanner';
import { MissingModule } from '@/components/MissingModule';
import { PackRow } from '@/components/PackRow';
import { Screen } from '@/components/Screen';
import { SpeechBubble } from '@/components/SpeechBubble';
import { type } from '@/components/typography';
import { WordChip } from '@/components/WordChip';
import { noteCarrotCount, useCarrotSnack } from '@/features/carrots/carrots';
import { useFetchInfo } from '@/features/fetch/useFetchInfo';
import { usePacks } from '@/features/packs/usePacks';
import { hasFetch, hasSearch, photosModule, type Pack, type Stats } from '@/features/photos/photos';
import { useScanState } from '@/features/scan/useScanState';
import { useWordCounts } from '@/features/search/useWordCounts';
import { allWords, type Word } from '@/features/search/words';
import { packQueue, useSession, type Session } from '@/features/session/session';
import { usePicks } from '@/features/session/usePicks';
import { useStats } from '@/features/session/useStats';
import { formatBytes, formatCount, photos } from '@/lib/format';
import { canvas } from '@/theme/extras';
import { border, colors, fonts, radius } from '@/theme/theme';

/** Word chips shown on the report; the search screen shows them all. */
const TOP_WORDS = 6;

/** Bin Bunny with a mini carrot, for the Play fetch card. */
const FETCH_ART = require('@/assets/mascot/bin-bunny-fetch-512.png');

/** Since-install numbers are worth showing once something was cleared and the first count exists. */
function sinceInstall(stats: Stats | null): (Stats & { firstPhotos: number }) | null {
  return stats && stats.firstPhotos !== null && stats.clearedCount > 0
    ? { ...stats, firstPhotos: stats.firstPhotos }
    : null;
}

/**
 * The share text, biggest story first: the library since install, then this session,
 * then what the scan found. Numbers only. Never a photo.
 */
function shareMessage(stats: Stats | null, session: Session, junkCount: number): string {
  const since = sinceInstall(stats);
  if (since) {
    return (
      `With Bin Bunny my photo library went from ${formatCount(since.firstPhotos)} to ` +
      `${formatCount(since.photosNow)} photos. ${formatCount(since.clearedCount)} photos of clutter munched so far.`
    );
  }
  if (session.clearedCount > 0) {
    return `I just fed Bin Bunny ${formatCount(session.clearedCount)} photos of clutter.`;
  }
  return `Bin Bunny dug up ${formatCount(junkCount)} photos of clutter in my library.`;
}

/** Screen 2, Junk report ("Your junk haul"): total junk, progress, the five biggest snacks, and every other snack. */
export default function Report() {
  const scan = useScanState();
  const { packs, totalCount, totalBytes, loading } = usePacks();
  const session = useSession();
  const stats = useStats();
  const since = sinceInstall(stats);
  const next = packQueue(packs, undefined, session.skipped)[0];
  const picks = usePicks(packs);
  const words = useMemo(() => allWords(), []);
  const { counts } = useWordCounts(words);
  const topWords = words
    .filter((word) => (counts.get(word.id)?.count ?? 0) > 0)
    .sort((a, b) => (counts.get(b.id)?.count ?? 0) - (counts.get(a.id)?.count ?? 0))
    .slice(0, TOP_WORDS);
  const openWord = (word: Word) => router.push({ pathname: '/word/[id]', params: { id: word.id } });
  const fetchInfo = useFetchInfo();
  // The carrot easter egg: photos of carrots, pinned at the top as the Carrot snack.
  const carrots = useCarrotSnack();
  useEffect(() => {
    if (!carrots.loading) noteCarrotCount(carrots.count);
  }, [carrots.loading, carrots.count]);

  if (!photosModule) {
    return <MissingModule />;
  }

  const biggest = packs.slice(0, 5);
  const rest = packs.slice(5);
  const openPack = (pack: Pack) => router.push({ pathname: '/pack/[id]', params: { id: pack.id } });

  async function shareNumbers() {
    await Share.share({ message: shareMessage(stats, session, totalCount) });
  }

  const canShare = totalCount > 0 || session.clearedCount > 0 || since !== null;

  return (
    <Screen
      scroll
      footer={
        <>
          {picks.count > 0 ? (
            <PrimaryButton
              label={picks.label}
              onPress={picks.open}
              accessibilityHint="Opens your picked snacks together for review"
            />
          ) : (
            <PrimaryButton
              label={session.clearedCount > 0 ? 'Keep munching' : 'Start munching'}
              onPress={() => next && openPack(next)}
              disabled={!next}
            />
          )}
          {stats && stats.clearedCount > 0 ? (
            // Since-install totals as a picture (design B, decision 76).
            <SecondaryButton
              label="Make my haul card"
              icon={<ShareIcon />}
              onPress={() => router.push('/haul-card')}
              accessibilityHint="Shows your totals since install as a picture you can share"
            />
          ) : (
            <SecondaryButton
              label="Share my numbers"
              icon={<ShareIcon />}
              onPress={shareNumbers}
              disabled={!canShare}
            />
          )}
          <Text style={[type.caption, styles.center]}>
            {stats && stats.clearedCount > 0
              ? 'Numbers only, plus your picture and name if you add them.'
              : 'Numbers only. Sharing never includes a photo.'}
          </Text>
        </>
      }
    >
      <BackButton fallback="/scan" />
      <SpeechBubble
        state={totalCount > 0 ? 'hungry' : 'idle'}
        text={
          totalCount > 0
            ? `I rummaged through ${formatCount(scan.scanned)} photos. Here is the clutter.`
            : loading
              ? 'Counting the clutter…'
              : 'I found no clutter yet. Nice and tidy.'
        }
      />
      <Text style={type.title}>Your clutter haul</Text>
      {!scan.done && scan.total > 0 ? (
        <InfoBanner>
          {`Still rummaging: ${formatCount(scan.scanned)} of ${formatCount(scan.total)} checked. More snacks turn up as I go.`}
        </InfoBanner>
      ) : null}
      {carrots.count > 0 ? <CarrotSnackCard snack={carrots} onOpen={() => router.push('/carrots')} /> : null}
      <View style={styles.totalCard} accessible accessibilityLabel={`${formatCount(totalCount)} photos look like clutter`}>
        <Text style={styles.totalNumber}>{formatCount(totalCount)}</Text>
        <Text style={styles.totalLabel}>photos look like clutter</Text>
        <Text style={type.onInkMuted}>
          About {formatBytes(totalBytes)} across {packs.length} {packs.length === 1 ? 'snack' : 'snacks'}
        </Text>
      </View>

      {since || session.clearedCount > 0 ? (
        <View style={styles.progressCard}>
          <Text style={type.sectionLabel}>Munched so far</Text>
          {since ? (
            <Text style={styles.progressBig}>
              {`${formatCount(since.firstPhotos)} down to ${formatCount(since.photosNow)} photos`}
            </Text>
          ) : null}
          {since ? (
            <Text style={type.bodySmall}>
              {`${formatCount(since.clearedCount)} munched since you started, ${formatBytes(since.clearedBytes)}`}
            </Text>
          ) : null}
          {/* The session line adds nothing while it equals the since-install line. */}
          {session.clearedCount > 0 && (!since || session.clearedCount < since.clearedCount) ? (
            <Text style={since ? type.caption : styles.progressBig}>
              {`${formatCount(session.clearedCount)} munched this session, ${formatBytes(session.clearedBytes)}`}
            </Text>
          ) : null}
        </View>
      ) : null}

      {hasFetch(photosModule) ? (
        <Pressable
          onPress={() => router.push('/fetch')}
          accessibilityRole="button"
          accessibilityLabel={
            fetchInfo.best ? `Play fetch. Best score ${formatCount(fetchInfo.best)}` : 'Play fetch'
          }
          accessibilityHint="Clear photos one at a time. Swipe left to feed, right to keep."
          style={({ pressed }) => [styles.fetchCard, pressed && styles.pressed]}
        >
          <Image source={FETCH_ART} style={styles.fetchArt} contentFit="contain" />
          <View style={styles.fetchText}>
            <Text style={styles.fetchTitle}>Play fetch</Text>
            <Text style={type.bodySmall}>Clear photos one at a time with Bin Bunny. Swipe left to feed, right to keep.</Text>
            {fetchInfo.best ? <Text style={type.strong}>Best: {formatCount(fetchInfo.best)}</Text> : null}
          </View>
          <ChevronRightIcon />
        </Pressable>
      ) : null}

      {hasSearch(photosModule) ? (
        <>
          <Text style={[type.sectionLabel, styles.section]}>Search by word</Text>
          <Pressable
            onPress={() => router.push('/search')}
            accessibilityRole="search"
            accessibilityLabel="Search by word"
            accessibilityHint="Opens word search"
            style={({ pressed }) => [styles.searchField, pressed && styles.pressed]}
          >
            <SearchIcon />
            <Text style={styles.searchPlaceholder}>Receipt, pet, promo, any word</Text>
          </Pressable>
          {topWords.length > 0 ? (
            <View style={styles.chips}>
              {topWords.map((word) => (
                <WordChip
                  key={word.id}
                  name={word.name}
                  count={counts.get(word.id)?.count}
                  onPress={() => openWord(word)}
                />
              ))}
            </View>
          ) : null}
        </>
      ) : null}

      {biggest.length > 0 ? (
        <>
          <View style={[styles.sectionRow, styles.section]}>
            <Text style={type.sectionLabel}>{biggest.length === 5 ? 'Five biggest snacks' : 'Snacks'}</Text>
            <TextButton label={picks.allPicked ? 'Unselect all' : 'Select all'} onPress={picks.toggleAll} />
          </View>
          <Text style={type.secondary}>Tap a snack to open it, or tick a few to munch them together.</Text>
          <View style={styles.list}>
            {biggest.map((pack) => (
              <PackRow
                key={pack.id}
                pack={pack}
                onPress={openPack}
                picked={picks.isPicked(pack.id)}
                onPick={() => picks.toggle(pack.id)}
              />
            ))}
          </View>
        </>
      ) : null}

      {rest.length > 0 ? (
        <>
          <Text style={[type.sectionLabel, styles.section]}>Everything else I dug up</Text>
          <View style={styles.list}>
            {rest.map((pack) => (
              <PackRow
                key={pack.id}
                pack={pack}
                onPress={openPack}
                picked={picks.isPicked(pack.id)}
                onPick={() => picks.toggle(pack.id)}
              />
            ))}
          </View>
        </>
      ) : null}

      {hasFetch(photosModule) ? (
        <Pressable
          onPress={() => router.push('/stash')}
          accessibilityRole="button"
          accessibilityLabel="Your stash"
          accessibilityHint="Photos you kept. Take some out so they can show up again."
          style={({ pressed }) => [styles.stashRow, styles.section, pressed && styles.pressed]}
        >
          <View style={styles.fetchText}>
            <Text style={type.rowTitle}>Your stash</Text>
            <Text style={type.secondary}>
              {fetchInfo.stashed === null ? 'Photos you kept' : `${photos(fetchInfo.stashed)} kept safe`}
            </Text>
          </View>
          <ChevronRightIcon />
        </Pressable>
      ) : null}

      {!scan.done ? (
        <TextButton label="Watch me rummage" onPress={() => router.push('/scan')} />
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
  progressCard: {
    backgroundColor: colors.paper,
    borderWidth: border.width,
    borderColor: border.color,
    borderRadius: radius.card,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 4,
  },
  progressBig: { fontFamily: fonts.heading, fontSize: 24, lineHeight: 30, color: colors.ink },
  list: { gap: 8 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  searchField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 52,
    paddingHorizontal: 14,
    borderRadius: radius.row,
    backgroundColor: colors.paper,
    borderWidth: border.width,
    borderColor: border.color,
  },
  searchPlaceholder: { fontFamily: fonts.bodyBold, fontSize: 17, color: colors.slate },
  pressed: { opacity: 0.85 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fetchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: radius.card,
    backgroundColor: colors.paper,
    borderWidth: border.width,
    borderColor: border.color,
  },
  fetchArt: { width: 72, height: 72 },
  fetchText: { flex: 1, gap: 2 },
  fetchTitle: { fontFamily: fonts.heading, fontSize: 22, lineHeight: 27, color: colors.ink },
  stashRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
    paddingHorizontal: 14,
    borderRadius: radius.row,
    backgroundColor: colors.paper,
    borderWidth: border.width,
    borderColor: border.color,
  },
});
