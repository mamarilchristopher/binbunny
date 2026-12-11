import { Image, type ImageSource } from 'expo-image';
import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AppState, StyleSheet, View, type ImageRequireSource } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

export type BunnyState = 'idle' | 'rummaging' | 'hungry' | 'shredding' | 'full' | 'asleep' | 'lounging';
type RestState = Exclude<BunnyState, 'shredding'>;
export type OneShot = 'hello' | 'begging' | 'feast';

// Still poses, 512 px, from the brand pack. Used when motion is off or the screen is hidden.
const STILLS: Record<BunnyState, ImageRequireSource> = {
  idle: require('@/assets/mascot/bin-bunny-idle-512.png'),
  rummaging: require('@/assets/mascot/bin-bunny-rummaging-512.png'),
  hungry: require('@/assets/mascot/bin-bunny-hungry-512.png'),
  shredding: require('@/assets/mascot/bin-bunny-shredding-512.png'),
  full: require('@/assets/mascot/bin-bunny-full-512.png'),
  asleep: require('@/assets/mascot/bin-bunny-asleep-512.png'),
  // Cut from the clip like the rummaging still, as it has no brand-pack pose.
  lounging: require('@/assets/mascot/bin-bunny-lounging-512.png'),
};

// Animated clips from the brand pack (brand/animations/ANIMATIONS.md): 720 px transparent WebP.
const LOOPS: Record<RestState, ImageRequireSource> = {
  idle: require('@/assets/mascot/anim/bin-bunny-idle-loop-transparent.webp'),
  // Head down in the bin, tail up, feet kicking, then a hop and a dive back in (decision 71).
  rummaging: require('@/assets/mascot/anim/bin-bunny-rummaging-loop-transparent.webp'),
  hungry: require('@/assets/mascot/anim/bin-bunny-hungry-loop-transparent.webp'),
  full: require('@/assets/mascot/anim/bin-bunny-full-loop-transparent.webp'),
  asleep: require('@/assets/mascot/anim/bin-bunny-asleep-loop-transparent.webp'),
  // Lying back in the bin belly up after the carrot feast (carrot easter egg, decision 82).
  lounging: require('@/assets/mascot/anim/bin-bunny-lounging-loop-transparent.webp'),
};

type OneShotClip = {
  source: ImageRequireSource;
  ms: number;
  /** The loop it hands over to. Its last frame is that loop's first, frame for frame. */
  then: RestState;
  /** Shown for `ms` instead when Reduce Motion is on. Without one, Reduce Motion skips the clip. */
  still?: ImageRequireSource;
};

// One-shots play once, then hand over to the loop they end on.
const ONE_SHOTS: Record<OneShot, OneShotClip> = {
  hello: { source: require('@/assets/mascot/anim/bin-bunny-hello-transparent.webp'), ms: 2300, then: 'idle' },
  // Carrot easter egg (decision 82): paws clasped, carrot eyes, three hops. Plays once when carrot
  // photos turn up and again on a tap, never on a timer (Chris: keep it rare and short).
  begging: {
    source: require('@/assets/mascot/anim/bin-bunny-beg-carrots-transparent.webp'),
    ms: 2000,
    then: 'idle',
    still: require('@/assets/mascot/bin-bunny-begging-512.png'),
  },
  // Cleared after the carrot snack: three carrots eaten end to end, then it flops back belly up.
  feast: { source: require('@/assets/mascot/anim/bin-bunny-carrot-feast-transparent.webp'), ms: 4100, then: 'lounging' },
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
  lounging: 'Bin Bunny, full of carrots, lying back in its bin',
};

const ONE_SHOT_LABELS: Record<OneShot, string> = {
  hello: 'Bin Bunny pops out of a blue bin',
  begging: 'Bin Bunny begging for carrots',
  feast: 'Bin Bunny munching a bunch of carrots',
};

/** Cross-fade between poses that have no clip joining them (ANIMATIONS.md). */
const CROSS_FADE_MS = 150;

/** How long past its length a one-shot may wait for its load to be reported before it ends anyway. */
const LOAD_GRACE_MS = 1500;

/**
 * The clip for play number `play`. On the phone, switching the image back to a one-shot plays it
 * from its first frame. In the browser demo, where a required file is an address, a browser plays a
 * one-shot once per address and then keeps its last frame, so each replay gets an address of its own.
 */
function clipFor(source: ImageRequireSource, play: number): ImageSource | ImageRequireSource {
  const web = source as unknown as { uri?: unknown };
  if (play > 0 && typeof web === 'object' && web !== null && typeof web.uri === 'string') {
    return { ...(web as ImageSource), uri: `${web.uri}?play=${play}` };
  }
  return source;
}

function subscribeAppState(onChange: () => void) {
  const subscription = AppState.addEventListener('change', onChange);
  return () => subscription.remove();
}

type Props = {
  state: BunnyState;
  /** The mascot's own box. The clip around it is half as big again, for sparkles and scraps. */
  size?: number;
  /**
   * A one-shot to play before the resting loop: `hello` on the first screen, `begging` on the
   * Carrot snack card, `feast` on Cleared after the carrot snack.
   */
  intro?: OneShot;
  /** A new number plays `intro` again from its first frame. Change it only once `onIntroEnd` ran. */
  replay?: number;
  /** Called when `intro` has finished, or was skipped for Reduce Motion. */
  onIntroEnd?: () => void;
};

/**
 * Bin Bunny. Plays the brand pack's animated clips: a loop for each resting state, the shred and
 * carrot loop on Cleared, and one-shots (`hello`, `begging`, `feast`) that hand over to the loop
 * they end on. Shows the still pose instead when Reduce Motion is on, when the screen is not in
 * front, or when the app is in the background, so loops never run unseen.
 */
export function BinBunny({ state, size = 176, intro, replay = 0, onIntroEnd }: Props) {
  const reduceMotion = useReducedMotion();
  const focused = useIsFocused();
  const appActive = useSyncExternalStore(subscribeAppState, () => AppState.currentState === 'active');
  const moving = !reduceMotion && focused && appActive;

  const oneShot: OneShot | undefined = state === 'shredding' ? undefined : intro;
  const rest: RestState = state === 'shredding' ? 'full' : state;
  // Each play has its own key, so a replay of the same clip counts as a new play.
  const playKey = oneShot ? `${oneShot}:${replay}` : null;
  const [finished, setFinished] = useState<string | null>(null);
  const pending = oneShot !== undefined && finished !== playKey;
  const playing = moving && pending;
  // With Reduce Motion, a one-shot that has a still shows it for the clip's length instead. On a
  // hidden screen or in the background, the one-shot waits until it can be seen.
  const stillShot = reduceMotion && pending && oneShot && ONE_SHOTS[oneShot].still ? oneShot : undefined;

  const endRef = useRef(onIntroEnd);
  useEffect(() => {
    endRef.current = onIntroEnd;
  }, [onIntroEnd]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The play whose timer is running, so the fallback below doesn't replace a timer set on load.
  const timed = useRef<string | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const finishAfter = useCallback((key: string, ms: number) => {
    if (timer.current) clearTimeout(timer.current);
    timed.current = key;
    timer.current = setTimeout(() => {
      setFinished(key);
      endRef.current?.();
    }, ms);
  }, []);

  // Stills have nothing to load, so their timer starts at once.
  useEffect(() => {
    if (stillShot && playKey) finishAfter(playKey, ONE_SHOTS[stillShot].ms);
  }, [stillShot, playKey, finishAfter]);

  // The clip's timer starts when it has loaded. In case a load is never reported, it ends anyway.
  useEffect(() => {
    if (playing && oneShot && playKey && timed.current !== playKey) {
      finishAfter(playKey, ONE_SHOTS[oneShot].ms + LOAD_GRACE_MS);
    }
  }, [playing, oneShot, playKey, finishAfter]);

  if (!moving) {
    // Reduce Motion skips one-shots without a still: show the pose they end on.
    return (
      <View
        style={{ width: size, height: size }}
        accessible
        accessibilityLabel={stillShot ? ONE_SHOT_LABELS[stillShot] : LABELS[state]}
      >
        <Image
          source={stillShot ? ONE_SHOTS[stillShot].still : STILLS[rest]}
          style={StyleSheet.absoluteFill}
          contentFit="contain"
          transition={CROSS_FADE_MS}
        />
      </View>
    );
  }

  // A one-shot's last frame is its loop's first, so that hand-over needs no fade. Nor does a replay:
  // `begging` starts on the idle loop's first frame and ends on it.
  const handedOver = oneShot !== undefined && (playing ? finished !== null : ONE_SHOTS[oneShot].then === rest);
  const clip = size * 1.5;
  return (
    <View
      style={{ width: size, height: size }}
      pointerEvents="none"
      accessible
      accessibilityLabel={playing && oneShot ? ONE_SHOT_LABELS[oneShot] : LABELS[state]}
    >
      <Image
        source={
          state === 'shredding'
            ? SHRED_MUNCH_LOOP
            : playing && oneShot
              ? clipFor(ONE_SHOTS[oneShot].source, replay)
              : LOOPS[rest]
        }
        // Counted from when the clip has loaded, so a slow first load doesn't cut it short.
        onLoad={playing && oneShot && playKey ? () => finishAfter(playKey, ONE_SHOTS[oneShot].ms) : undefined}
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
