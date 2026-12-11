import { Image } from 'expo-image';
import { useCallback, useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { thumbnailSource } from '@/features/photos/photos';
import { border, colors, fonts, radius } from '@/theme/theme';

/** Left feeds the photo to Bin Bunny, right keeps it. */
export type SwipeChoice = 'feed' | 'keep';

export type SwipeCardHandle = { swipe: (choice: SwipeChoice) => void };

type Props = {
  id: string;
  /** 0 is the top card, the one you swipe. 1 is the next photo, peeking out behind it. */
  depth: 0 | 1;
  /** A card brought back by Undo slides in from the side it left by. */
  enterFrom?: SwipeChoice;
  onSwiped: (id: string, choice: SwipeChoice) => void;
  accessibilityLabel: string;
  ref?: Ref<SwipeCardHandle>;
};

/** How far, in points, a card must travel to count as a swipe, or how fast a flick must be. */
const SWIPE_DISTANCE = 110;
const SWIPE_VELOCITY = 800;
const OUT_MS = 180;
const SPRING = { damping: 18, stiffness: 220 };

/**
 * One photo in Play fetch. Drag it left to feed it, right to keep it, like a dating-app card.
 * Past the line it flies off; short of it, it springs back. The Feed and Keep buttons call
 * `swipe` through the ref, so both ways look the same.
 */
export function SwipeCard({ id, depth, enterFrom, onSwiped, accessibilityLabel, ref }: Props) {
  const { width } = useWindowDimensions();
  const off = width * 1.3;
  const x = useSharedValue(enterFrom === 'feed' ? -off : enterFrom === 'keep' ? off : 0);
  const y = useSharedValue(0);
  const lift = useSharedValue(depth === 0 ? 1 : 0);
  // Set once the card is on its way out, so a second swipe or tap does nothing.
  const gone = useSharedValue(false);

  // The latest callback, read when the swipe ends rather than when the gesture was set up.
  const latest = useRef(onSwiped);
  useEffect(() => {
    latest.current = onSwiped;
  }, [onSwiped]);
  const finish = useCallback((choice: SwipeChoice) => latest.current(id, choice), [id]);

  useEffect(() => {
    lift.set(withTiming(depth === 0 ? 1 : 0, { duration: 160 }));
  }, [depth, lift]);

  useEffect(() => {
    if (enterFrom) x.set(withSpring(0, SPRING));
  }, [enterFrom, x]);

  const flyOut = (choice: SwipeChoice) => {
    'worklet';
    if (gone.get()) return;
    gone.set(true);
    // With Reduce Motion on, Reanimated skips to the end and still calls back.
    x.set(
      withTiming(choice === 'feed' ? -off : off, { duration: OUT_MS }, () => {
        scheduleOnRN(finish, choice);
      }),
    );
  };

  useImperativeHandle(ref, () => ({ swipe: (choice: SwipeChoice) => flyOut(choice) }));

  const pan = usePanGesture({
    enabled: depth === 0,
    // Horizontal drags only, so a small wobble while tapping does nothing.
    activeOffsetX: [-12, 12],
    onUpdate: (event) => {
      if (gone.get()) return;
      x.set(event.translationX);
      y.set(event.translationY * 0.4);
    },
    onDeactivate: (event) => {
      if (gone.get()) return;
      const far = Math.abs(event.translationX) > SWIPE_DISTANCE;
      const flicked =
        Math.abs(event.velocityX) > SWIPE_VELOCITY && Math.sign(event.velocityX) === Math.sign(event.translationX);
      if (far || flicked) {
        flyOut(event.translationX < 0 ? 'feed' : 'keep');
      } else {
        x.set(withSpring(0, SPRING));
        y.set(withSpring(0, SPRING));
      }
    },
  });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.get() },
      { translateY: y.get() + (1 - lift.get()) * 14 },
      { rotate: `${(x.get() / width) * 14}deg` },
      { scale: 0.94 + 0.06 * lift.get() },
    ],
  }));
  const feedStamp = useAnimatedStyle(() => ({
    opacity: interpolate(x.get(), [-SWIPE_DISTANCE, -24], [1, 0], Extrapolation.CLAMP),
  }));
  const keepStamp = useAnimatedStyle(() => ({
    opacity: interpolate(x.get(), [24, SWIPE_DISTANCE], [0, 1], Extrapolation.CLAMP),
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[styles.card, cardStyle]}
        accessible={depth === 0}
        accessibilityElementsHidden={depth !== 0}
        importantForAccessibility={depth === 0 ? 'yes' : 'no-hide-descendants'}
        accessibilityLabel={accessibilityLabel}
        accessibilityActions={[
          { name: 'feed', label: 'Feed to Bin Bunny' },
          { name: 'keep', label: 'Keep' },
        ]}
        onAccessibilityAction={(event) => {
          const name = event.nativeEvent.actionName;
          if (name === 'feed' || name === 'keep') flyOut(name);
        }}
      >
        {/* Touches go to the card, not the picture: in a browser, dragging a picture with the
            mouse starts the browser's own image drag, which cancels the swipe. */}
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Image
            source={thumbnailSource(id)}
            recyclingKey={id}
            cachePolicy="memory"
            contentFit="contain"
            transition={0}
            style={StyleSheet.absoluteFill}
            accessibilityIgnoresInvertColors
          />
        </View>
        {/* Like a dating app: the word shows on the side the card is leaving from. */}
        <Animated.View style={[styles.stamp, styles.feedStamp, feedStamp]} pointerEvents="none">
          <Text style={styles.stampText}>Feed</Text>
        </Animated.View>
        <Animated.View style={[styles.stamp, styles.keepStamp, keepStamp]} pointerEvents="none">
          <Text style={styles.stampText}>Keep</Text>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.paper,
    borderWidth: border.width,
    borderColor: border.color,
    borderRadius: radius.card,
    overflow: 'hidden',
  },
  stamp: {
    position: 'absolute',
    top: 18,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: border.width,
    borderColor: colors.ink,
  },
  feedStamp: { right: 18, backgroundColor: colors.carrot, transform: [{ rotate: '12deg' }] },
  keepStamp: { left: 18, backgroundColor: colors.paper, transform: [{ rotate: '-12deg' }] },
  // Ink on Carrot, never white (BRAND.md).
  stampText: { fontFamily: fonts.heading, fontSize: 26, color: colors.ink },
});
