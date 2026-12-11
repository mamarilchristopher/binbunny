import { Image } from 'expo-image';
import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AppState, StyleSheet, View, type ImageRequireSource } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

export type BunnyState = 'idle' | 'rummaging' | 'hungry' | 'shredding' | 'full' | 'asleep';
type RestState = Exclude<BunnyState, 'shredding'>;
type OneShot = 'hello';

// Still poses, 512 px, from the brand pack. Used when motion is off or the screen is hidden.
const STILLS: Record<BunnyState, ImageRequireSource> = {
  idle: require('@/assets/mascot/bin-bunny-idle-512.png'),
  rummaging: require('@/assets/mascot/bin-bunny-rummaging-512.png'),
  hungry: require('@/assets/mascot/bin-bunny-hungry-512.png'),
  shredding: require('@/assets/mascot/bin-bunny-shredding-512.png'),
  full: require('@/assets/mascot/bin-bunny-full-512.png'),
  asleep: require('@/assets/mascot/bin-bunny-asleep-512.png'),
};

// Animated clips from the brand pack (brand/animations/ANIMATIONS.md): 720 px transparent WebP.
const LOOPS: Record<RestState, ImageRequireSource> = {
  idle: require('@/assets/mascot/anim/bin-bunny-idle-loop-transparent.webp'),
  // Head down in the bin, tail up, feet kicking, then a hop and a dive back in (decision 71).
  rummaging: require('@/assets/mascot/anim/bin-bunny-rummaging-loop-transparent.webp'),
  hungry: require('@/assets/mascot/anim/bin-bunny-hungry-loop-transparent.webp'),
  full: require('@/assets/mascot/anim/bin-bunny-full-loop-transparent.webp'),
  asleep: require('@/assets/mascot/anim/bin-bunny-asleep-loop-transparent.webp'),
};

// One-shots play once, then hand over to the loop they end on. Those joins match frame for frame.
const ONE_SHOTS: Record<OneShot, { source: ImageRequireSource; ms: number; then: RestState }> = {
  hello: { source: require('@/assets/mascot/anim/bin-bunny-hello-transparent.webp'), ms: 2300, then: 'idle' },
};

/**
 * Cleared plays `shred-munch-loop` for as long as it is open: the shred (3.5 s), then Bin Bunny
 * finds a carrot in the bin and munches it (3.0 s), then the shred again. It starts with the
 * shred, so the numbers still fade in when the shred's Full face appears.
 */
const SHRED_MUNCH_LOOP: ImageRequireSource = require('@/assets/mascot/anim/bin-bunny-shred-munch-loop-transparent.webp');

const LABELS: Record<BunnyState, string> = {
  idle: 'Bin Bunny peeking out of a blue bin',
  rummaging: 'Bin Bunny rummaging through your photos',
  hungry: 'Bin Bunny, hungry for clutter',
  shredding: 'Bin Bunny munching clutter',
  full: 'Bin Bunny, full and happy',
  asleep: 'Bin Bunny, dozing in its bin',
};

/** Cross-fade between poses that have no clip joining them (ANIMATIONS.md). */
const CROSS_FADE_MS = 150;

function subscribeAppState(onChange: () => void) {
  const subscription = AppState.addEventListener('change', onChange);
  return () => subscription.remove();
}

type Props = {
  state: BunnyState;
  /** The mascot's own box. The clip around it is half as big again, for sparkles and scraps. */
  size?: number;
  /** Plays `hello` before the idle loop, on the first screen. */
  intro?: 'hello';
};

/**
 * Bin Bunny. Plays the brand pack's animated clips: a loop for each resting state, the shred and
 * carrot loop on Cleared, and the `hello` one-shot, which hands over to idle. Shows the still
 * pose instead when Reduce Motion is on, when the screen is not in front, or when the app is in
 * the background, so loops never run unseen.
 */
export function BinBunny({ state, size = 176, intro }: Props) {
  const reduceMotion = useReducedMotion();
  const focused = useIsFocused();
  const appActive = useSyncExternalStore(subscribeAppState, () => AppState.currentState === 'active');
  const moving = !reduceMotion && focused && appActive;

  const oneShot: OneShot | undefined = state === 'shredding' ? undefined : intro;
  const rest: RestState = state === 'shredding' ? 'full' : state;
  const [finished, setFinished] = useState<OneShot | null>(null);
  const playing = moving && oneShot !== undefined && finished !== oneShot;

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  // Counted from when the clip has loaded, so a slow first load doesn't cut it short.
  const startOneShotTimer = () => {
    if (!oneShot) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setFinished(oneShot), ONE_SHOTS[oneShot].ms);
  };

  if (!moving) {
    // Reduce Motion skips one-shots: show the pose they end on.
    return (
      <View style={{ width: size, height: size }} accessible accessibilityLabel={LABELS[state]}>
        <Image source={STILLS[rest]} style={StyleSheet.absoluteFill} contentFit="contain" transition={CROSS_FADE_MS} />
      </View>
    );
  }

  // A one-shot's last frame is its loop's first, so that hand-over needs no fade.
  const handedOver = oneShot !== undefined && finished === oneShot && ONE_SHOTS[oneShot].then === rest;
  const clip = size * 1.5;
  return (
    <View
      style={{ width: size, height: size }}
      pointerEvents="none"
      accessible
      accessibilityLabel={LABELS[state]}
    >
      <Image
        source={
          state === 'shredding' ? SHRED_MUNCH_LOOP : playing && oneShot ? ONE_SHOTS[oneShot].source : LOOPS[rest]
        }
        onLoad={playing ? startOneShotTimer : undefined}
        transition={handedOver ? 0 : CROSS_FADE_MS}
        contentFit="contain"
        // libwebp blends transparent animated frames correctly; Apple's codec may not.
        useAppleWebpCodec={false}
        // The clip's square puts the mascot's box 1/6 in from the left and 4/15 down from the top.
        style={{ position: 'absolute', width: clip, height: clip, left: -size / 4, top: -size * 0.4 }}
      />
    </View>
  );
}
