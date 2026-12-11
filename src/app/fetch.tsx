import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BinBunny } from '@/components/BinBunny';
import { PrimaryButton, TextButton } from '@/components/Button';
import { FetchBunny, type FetchPlay } from '@/components/FetchBunny';
import { InfoBanner } from '@/components/InfoBanner';
import { MissingModule } from '@/components/MissingModule';
import { Screen } from '@/components/Screen';
import { SwipeCard, type SwipeCardHandle, type SwipeChoice } from '@/components/SwipeCard';
import { type } from '@/components/typography';
import { logFromApp } from '@/features/debug/logStore';
import { hasFetch, photosModule, type Asset, type FetchScore, type TrashStatus } from '@/features/photos/photos';
import { clearedBytes, recordClear } from '@/features/session/session';
import { formatBytes, formatCount, formatDate, photos } from '@/lib/format';
import { border, colors, fonts, radius, sizes } from '@/theme/theme';

/** Photos asked for at a time, and how few may be left before asking for more. */
const PAGE = 40;
const LOW_WATER = 8;

const MESSAGES: Record<Exclude<TrashStatus, 'deleted'>, string> = {
  cancelled: 'Nothing was deleted. Your swipes are still here.',
  timeout: 'iOS didn’t answer, so nothing changed. Try again.',
  failed: 'Nothing was deleted. Try again in a moment.',
};

type Swipe = { asset: Asset; choice: SwipeChoice };

/** Leaves fetch for the screen behind it, or the haul when there is none. */
function leave() {
  if (router.canGoBack()) router.back();
  else router.replace('/report');
}

/**
 * Play fetch (decisions 73 and 75): photos one at a time, newest first, from every photo the
 * safety rails allow. Swipe left to feed one to Bin Bunny, right to keep it. Keeps go to the
 * stash at once. Feeds wait, and iOS confirms them once, when you feed them (Done, or Feed now
 * at any point). No rounds: you play as long as you like, and your score is the photos fed.
 */
export default function PlayFetch() {
  // Photos not swiped yet, top card first.
  const [deck, setDeck] = useState<Asset[]>([]);
  const [end, setEnd] = useState(false);
  const [loaded, setLoaded] = useState(false);
  // Swipes that Undo can take back, latest last. Cleared once photos are fed.
  const [history, setHistory] = useState<Swipe[]>([]);
  // Swiped left, waiting for the iOS confirmation.
  const [toFeed, setToFeed] = useState<Asset[]>([]);
  const [keptCount, setKeptCount] = useState(0);
  // Fed this session and confirmed by iOS: the score.
  const [fed, setFed] = useState({ count: 0, bytes: 0 });
  const [phase, setPhase] = useState<'playing' | 'summary'>('playing');
  const [play, setPlay] = useState<FetchPlay | null>(null);
  const [returning, setReturning] = useState<{ id: string; side: SwipeChoice } | null>(null);
  const [feeding, setFeeding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [best, setBest] = useState(0);
  const [result, setResult] = useState<FetchScore | null>(null);

  const seen = useRef(new Set<string>());
  const cursor = useRef<Asset | null>(null);
  const loading = useRef(false);
  const topCard = useRef<SwipeCardHandle>(null);
  // Keep and un-keep writes run one after another, so an Undo never lands before its keep.
  const writes = useRef<Promise<void>>(Promise.resolve());

  const module = hasFetch(photosModule) ? photosModule : null;

  const loadMore = useCallback(async () => {
    if (!module || loading.current) return;
    loading.current = true;
    try {
      const last = cursor.current;
      const page = await module.listFeedable(last?.id ?? null, last?.createdAt ?? null, PAGE);
      const lastOfPage = page[page.length - 1];
      if (lastOfPage) cursor.current = lastOfPage;
      const fresh = page.filter((asset) => !seen.current.has(asset.id));
      fresh.forEach((asset) => seen.current.add(asset.id));
      setDeck((current) => [...current, ...fresh]);
      if (page.length < PAGE) setEnd(true);
    } catch (error) {
      logFromApp('error', `Loading fetch photos failed: ${String(error)}`);
      setNotice('Bin Bunny couldn’t load more photos. Go back and try again.');
      setEnd(true);
    } finally {
      loading.current = false;
      setLoaded(true);
    }
  }, [module]);

  useEffect(() => {
    if (phase === 'playing' && !end && deck.length < LOW_WATER) loadMore();
  }, [deck.length, end, loadMore, phase]);

  useEffect(() => {
    module
      ?.getFetchBest()
      .then(setBest)
      .catch((error: unknown) => logFromApp('error', `Reading the fetch best failed: ${String(error)}`));
  }, [module]);

  const saveDecision = useCallback(
    (assetId: string, decision: 'keep' | null) => {
      if (!module) return;
      writes.current = writes.current
        .then(() => module.setDecision(assetId, decision))
        .catch((error: unknown) => logFromApp('error', `Saving a fetch keep failed: ${String(error)}`));
    },
    [module],
  );

  const onSwiped = useCallback(
    (assetId: string, choice: SwipeChoice) => {
      const asset = deck.find((item) => item.id === assetId);
      if (!asset) return;
      setDeck((current) => current.filter((item) => item.id !== assetId));
      setHistory((current) => [...current, { asset, choice }]);
      if (choice === 'feed') {
        setToFeed((current) => [...current, asset]);
      } else {
        setKeptCount((count) => count + 1);
        saveDecision(assetId, 'keep');
      }
      setPlay((current) => ({ clip: choice === 'feed' ? 'fetch' : 'sad', n: (current?.n ?? 0) + 1 }));
      setReturning(null);
      setNotice(null);
    },
    [deck, saveDecision],
  );

  if (!module) {
    return <MissingModule />;
  }

  const fedTotal = fed.count + toFeed.length;
  const top = deck[0];
  const next = deck[1];

  function undo() {
    const last = history[history.length - 1];
    if (!last) return;
    setHistory((current) => current.slice(0, -1));
    if (last.choice === 'feed') {
      setToFeed((current) => current.filter((asset) => asset.id !== last.asset.id));
    } else {
      setKeptCount((count) => count - 1);
      saveDecision(last.asset.id, null);
    }
    setDeck((current) => [last.asset, ...current]);
    setReturning({ id: last.asset.id, side: last.choice });
    setNotice(null);
  }

  /** Sends the waiting photos to Recently Deleted. iOS asks once for all of them. */
  async function feed(final: boolean) {
    const batch = toFeed;
    if (!module || batch.length === 0) return;
    setFeeding(true);
    setNotice(null);
    const ids = batch.map((asset) => asset.id);
    const bytes = batch.reduce((sum, asset) => sum + asset.bytes, 0);
    try {
      await writes.current;
      // The only delete in the app. iOS shows its own confirmation next.
      const outcome = await module.trashAssets(ids);
      logFromApp('info', `Fetch feed ${ids.length}: ${outcome.status}, ${outcome.count} deleted`);
      if (outcome.status === 'deleted') {
        const batchBytes = clearedBytes(bytes, ids.length, outcome.count);
        recordClear(outcome.count, batchBytes, [{ key: 'fetch', label: 'Play fetch', count: outcome.count }]);
        const score = fed.count + outcome.count;
        setFed({ count: score, bytes: fed.bytes + batchBytes });
        setToFeed((current) => current.filter((asset) => !ids.includes(asset.id)));
        // Fed photos are gone, so Undo starts over from here.
        setHistory([]);
        if (final) {
          const saved = await module.saveFetchScore(score);
          router.replace({
            pathname: '/cleared',
            params: {
              count: String(outcome.count),
              bytes: outcome.count === ids.length ? String(bytes) : '',
              fetchScore: String(score),
              fetchBest: String(saved.best),
              newBest: saved.isNewBest ? '1' : '',
            },
          });
          return;
        }
        setNotice(`${photos(outcome.count)} went to Recently Deleted. Keep going!`);
      } else {
        setNotice(MESSAGES[outcome.status]);
      }
    } catch (error) {
      logFromApp('error', `Fetch feed failed: ${String(error)}`);
      setNotice(MESSAGES.failed);
    }
    setFeeding(false);
  }

  async function done() {
    if (fedTotal === 0 && keptCount === 0) {
      leave();
      return;
    }
    setNotice(null);
    setPhase('summary');
    if (module && toFeed.length === 0 && fed.count > 0) {
      try {
        setResult(await module.saveFetchScore(fed.count));
      } catch (error) {
        logFromApp('error', `Saving the fetch score failed: ${String(error)}`);
      }
    }
  }

  if (phase === 'summary') {
    const waiting = toFeed.length;
    const scoreLine = result
      ? result.isNewBest
        ? 'New fetch high score!'
        : `Fetch score ${formatCount(fed.count)}. Best: ${formatCount(result.best)}`
      : best > 0
        ? `Best: ${formatCount(best)}`
        : null;
    return (
      <Screen
        scroll
        footer={
          <>
            {notice ? <InfoBanner>{notice}</InfoBanner> : null}
            {waiting > 0 ? (
              <PrimaryButton
                label={`Feed ${formatCount(waiting)} to Bin Bunny`}
                onPress={() => feed(true)}
                busy={feeding}
                accessibilityHint="iOS asks you to confirm once. Photos go to Recently Deleted."
              />
            ) : (
              <PrimaryButton label="Back to the haul" onPress={() => router.replace('/report')} />
            )}
            <View style={styles.center}>
              <TextButton label="Keep playing" onPress={() => setPhase('playing')} disabled={feeding} />
            </View>
          </>
        }
      >
        <View style={styles.summaryBunny}>
          <BinBunny state={waiting > 0 ? 'hungry' : fed.count > 0 ? 'full' : 'idle'} size={150} />
        </View>
        <Text style={[type.title, styles.centerText]}>Session done</Text>
        <Text style={[type.heading, styles.centerText]}>
          {formatCount(fedTotal)} fed, {formatCount(keptCount)} kept
        </Text>
        {scoreLine ? <Text style={[styles.score, styles.centerText]}>{scoreLine}</Text> : null}
        {waiting > 0 ? (
          <Text style={[type.body, styles.centerText]}>
            {`${photos(waiting)} still to feed. iOS asks you once, then ${waiting === 1 ? 'it goes' : 'they go'} to Recently Deleted.`}
          </Text>
        ) : null}
        {keptCount > 0 ? (
          <View style={styles.center}>
            <Text style={[type.bodySmall, styles.centerText]}>
              {keptCount === 1 ? 'The photo you kept is' : 'Photos you kept are'} in your stash.
            </Text>
            <TextButton label="See your stash" onPress={() => router.push('/stash')} />
          </View>
        ) : null}
      </Screen>
    );
  }

  const caption = top ? `${formatDate(top.createdAt)}, ${formatBytes(top.bytes)}` : ' ';

  return (
    <Screen
      gap={10}
      footer={
        <>
          {notice ? <InfoBanner>{notice}</InfoBanner> : null}
          <View style={styles.choices}>
            <ChoiceButton
              label="Feed"
              arrow="left"
              tone="carrot"
              onPress={() => topCard.current?.swipe('feed')}
              disabled={!top || feeding}
              hint="Swipe left does the same. iOS asks once, when you feed them."
            />
            <ChoiceButton
              label="Keep"
              arrow="right"
              tone="paper"
              onPress={() => topCard.current?.swipe('keep')}
              disabled={!top || feeding}
              hint="Swipe right does the same. Kept photos go to your stash."
            />
          </View>
          <View style={styles.center}>
            <TextButton label="Undo" onPress={undo} disabled={history.length === 0 || feeding} />
          </View>
        </>
      }
    >
      <View style={styles.topRow}>
        <Text style={[type.strong, styles.counter]} accessibilityLiveRegion="polite">
          {formatCount(fedTotal)} fed, {formatCount(keptCount)} kept
        </Text>
        {toFeed.length > 0 ? (
          <TextButton label={feeding ? 'Feeding…' : 'Feed now'} onPress={() => feed(false)} disabled={feeding} />
        ) : null}
        <TextButton label="Done" onPress={done} disabled={feeding} />
      </View>
      <View style={styles.bunny}>
        <FetchBunny play={play} size={104} />
      </View>
      <View style={styles.stack}>
        {top ? (
          // Drawn back to front, so the top card covers the next one.
          [next, top].map((asset) =>
            asset ? (
              <SwipeCard
                key={asset.id}
                ref={asset === top ? topCard : undefined}
                id={asset.id}
                depth={asset === top ? 0 : 1}
                enterFrom={returning?.id === asset.id ? returning.side : undefined}
                onSwiped={onSwiped}
                accessibilityLabel={`Photo from ${formatDate(asset.createdAt)}. Swipe left to feed it, right to keep it.`}
              />
            ) : null,
          )
        ) : (
          <View style={styles.empty}>
            {!loaded || !end ? (
              <Text style={[type.body, styles.centerText]}>Fetching photos…</Text>
            ) : (
              <>
                <Text style={[type.heading, styles.centerText]}>That’s every photo for now</Text>
                <Text style={[type.bodySmall, styles.centerText]}>
                  Photos from the last 7 days, faces, favourites, albums, edited photos and Live Photos always stay
                  safe, so fetch skips them. Photos show up here once Bin Bunny has rummaged through them.
                </Text>
              </>
            )}
          </View>
        )}
      </View>
      <Text style={[type.caption, styles.centerText]}>{top ? caption : ' '}</Text>
      {/* The how-to line shows until the first swipe, then gives its room to the photo. */}
      {top && fedTotal + keptCount === 0 ? (
        <Text style={[type.secondary, styles.centerText]}>Swipe left to feed, right to keep.</Text>
      ) : null}
    </Screen>
  );
}

/** Feed (Carrot, Ink text) and Keep (Paper) side by side, the same height. */
function ChoiceButton({
  label,
  arrow,
  tone,
  onPress,
  disabled,
  hint,
}: {
  label: string;
  arrow: 'left' | 'right';
  tone: 'carrot' | 'paper';
  onPress: () => void;
  disabled?: boolean;
  hint: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        { backgroundColor: tone === 'carrot' ? colors.carrot : colors.paper },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text style={styles.choiceLabel}>{arrow === 'left' ? `← ${label}` : `${label} →`}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center' },
  centerText: { textAlign: 'center' },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  counter: { flex: 1 },
  bunny: { alignItems: 'center', height: 104, marginTop: 14 },
  // Takes the room left over; short phones get a shorter card rather than an overlap.
  stack: { flex: 1, marginHorizontal: 8, minHeight: 120 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 8 },
  choices: { flexDirection: 'row', gap: 12 },
  choice: {
    flex: 1,
    height: sizes.primaryButtonHeight,
    borderRadius: radius.button,
    borderWidth: border.width,
    borderColor: border.color,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceLabel: { fontFamily: fonts.button, fontSize: 19, color: colors.ink },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.5 },
  summaryBunny: { alignItems: 'center', height: 150, marginTop: 56 },
  score: { fontFamily: fonts.heading, fontSize: 24, lineHeight: 30, color: colors.binBlue },
});
