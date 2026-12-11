import { Image } from 'expo-image';
import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AppState, StyleSheet, View, type ImageRequireSource } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

export type FetchClip = 'fetch' | 'sad';

/** One reaction to play. A new `n` restarts the clip, so fast swipes each get their own. */
export type FetchPlay = { clip: FetchClip; n: number };

const IDLE_LOOP: ImageRequireSource = require('@/assets/mascot/anim/bin-bunny-idle-loop-transparent.webp');

// Both clips start and end on the idle loop's first frame (brand/animations/ANIMATIONS.md).
const CLIPS: Record<FetchClip, { source: ImageRequireSource; ms: number }> = {
  // A mini carrot flies in from the left, Bin Bunny catches it and eats it in two chomps.
  fetch: { source: require('@/assets/mascot/anim/bin-bunny-fetch-catch-transparent.webp'), ms: 1000 },
  // Ears droop, a frown, a tear and a sigh, then it perks back up.
  sad: { source: require('@/assets/mascot/anim/bin-bunny-sad-keep-transparent.webp'), ms: 1600 },
};

// Stills for Reduce Motion, all cut from the clips the same way so they line up.
const STILLS: Record<FetchClip | 'idle', ImageRequireSource> = {
  idle: require('@/assets/mascot/bin-bunny-idle-clip-512.png'),
  fetch: require('@/assets/mascot/bin-bunny-fetch-512.png'),
  sad: require('@/assets/mascot/bin-bunny-sad-512.png'),
};

const LABELS: Record<FetchClip | 'idle', string> = {
  idle: 'Bin Bunny waiting for the next photo',
  fetch: 'Bin Bunny catches a carrot and eats it',
  sad: 'Bin Bunny looks a little sad, then perks up',
};

/** How long a still reaction shows when Reduce Motion is on. */
const STILL_MS = 700;

function subscribeAppState(onChange: () => void) {
  const subscription = AppState.addEventListener('change', onChange);
  return () => subscription.remove();
}

/**
 * Bin Bunny for Play fetch: the idle loop, with the carrot catch on every feed and the sad face
 * on every keep. With Reduce Motion, or when the screen is hidden, it shows still poses instead.
 */
export function FetchBunny({ play, size = 120 }: { play: FetchPlay | null; size?: number }) {
  const reduceMotion = useReducedMotion();
  const focused = useIsFocused();
  const appActive = useSyncExternalStore(subscribeAppState, () => AppState.currentState === 'active');
  const moving = !reduceMotion && focused && appActive;

  // The last reaction that finished, and the one whose clip has loaded.
  const [finished, setFinished] = useState(-1);
  const [loaded, setLoaded] = useState(-1);
  const active = play && play.n !== finished ? play : null;

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const finishAfter = (n: number, ms: number) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setFinished(n), ms);
  };

  // Stills have nothing to load, so their timer starts at once.
  useEffect(() => {
    if (moving || !play) return;
    if (timer.current) clearTimeout(timer.current);
    const n = play.n;
    timer.current = setTimeout(() => setFinished(n), STILL_MS);
  }, [moving, play]);

  const pose: FetchClip | 'idle' = active?.clip ?? 'idle';

  if (!moving) {
    return (
      <View style={{ width: size, height: size }} accessible accessibilityLabel={LABELS[pose]}>
        <Image source={STILLS[pose]} style={StyleSheet.absoluteFill} contentFit="contain" transition={120} />
      </View>
    );
  }

  const clip = size * 1.5;
  // The clip's square puts the mascot's box 1/6 in from the left and 4/15 down from the top.
  const clipStyle = { position: 'absolute' as const, width: clip, height: clip, left: -size / 4, top: -size * 0.4 };
  const showingClip = active !== null && loaded === active.n;
  return (
    <View style={{ width: size, height: size }} pointerEvents="none" accessible accessibilityLabel={LABELS[pose]}>
      <Image
        source={IDLE_LOOP}
        transition={0}
        contentFit="contain"
        // libwebp blends transparent animated frames correctly; Apple's codec may not.
        useAppleWebpCodec={false}
        // Hidden, not removed, while a clip plays, so it is ready the moment the clip ends.
        style={[clipStyle, { opacity: showingClip ? 0 : 1 }]}
      />
      {active ? (
        <Image
          // A new key per reaction restarts the clip from its first frame.
          key={active.n}
          source={CLIPS[active.clip].source}
          transition={0}
          contentFit="contain"
          useAppleWebpCodec={false}
          onLoad={() => {
            setLoaded(active.n);
            finishAfter(active.n, CLIPS[active.clip].ms);
          }}
          style={clipStyle}
        />
      ) : null}
    </View>
  );
}
