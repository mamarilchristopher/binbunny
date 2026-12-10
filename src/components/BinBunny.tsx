import { Image } from 'expo-image';
import { useEffect } from 'react';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

export type BunnyState = 'idle' | 'sniffing' | 'hungry' | 'shredding' | 'full' | 'asleep';

const SOURCES = {
  idle: require('@/assets/mascot/bin-bunny-idle-512.png'),
  sniffing: require('@/assets/mascot/bin-bunny-sniffing-512.png'),
  hungry: require('@/assets/mascot/bin-bunny-hungry-512.png'),
  shredding: require('@/assets/mascot/bin-bunny-shredding-512.png'),
  full: require('@/assets/mascot/bin-bunny-full-512.png'),
  asleep: require('@/assets/mascot/bin-bunny-asleep-512.png'),
} as const;

const LABELS: Record<BunnyState, string> = {
  idle: 'Bin Bunny peeking out of a blue bin',
  sniffing: 'Bin Bunny sniffing through your photos',
  hungry: 'Bin Bunny, hungry for junk',
  shredding: 'Bin Bunny shredding junk',
  full: 'Bin Bunny, full and happy',
  asleep: 'Bin Bunny, dozing in its bin',
};

type Props = {
  state: BunnyState;
  size?: number;
  /** A small idle motion: a sway while sniffing, a shake while shredding. */
  animate?: boolean;
};

/**
 * Bin Bunny from the brand pack's six poses. Uses the 512 px PNGs for now; the per-part
 * SVG animation (ear wiggle, the dive) comes with the daily loop in M4.
 */
export function BinBunny({ state, size = 176, animate = false }: Props) {
  const motion = useSharedValue(0);

  useEffect(() => {
    if (!animate) {
      motion.value = 0;
      return;
    }
    const swing = state === 'shredding' ? 1 : 0.5;
    const step = state === 'shredding' ? 70 : 600;
    motion.value = withRepeat(
      withSequence(
        withTiming(swing, { duration: step, easing: Easing.inOut(Easing.quad) }),
        withTiming(-swing, { duration: step * 2, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: step, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
    );
    return () => cancelAnimation(motion);
  }, [animate, motion, state]);

  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${motion.value * 4}deg` }, { translateY: Math.abs(motion.value) * 3 }],
  }));

  return (
    <Animated.View style={[{ width: size, height: size }, style]}>
      <Image
        source={SOURCES[state]}
        style={{ width: size, height: size }}
        contentFit="contain"
        accessibilityLabel={LABELS[state]}
      />
    </Animated.View>
  );
}
