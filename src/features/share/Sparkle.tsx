import Svg, { Path } from 'react-native-svg';

import { colors } from '@/theme/theme';

/** The four-point sparkle from the Hungry pose (brand pack), for the share cards. */
export function Sparkle({ size, fill = colors.cream }: { size: number; fill?: string }) {
  return (
    <Svg width={size} height={size} viewBox="-2 -2 29 29" accessibilityElementsHidden importantForAccessibility="no">
      <Path
        d="M12.5 0 l3.5 9 l9 3.5 l-9 3.5 l-3.5 9 l-3.5 -9 l-9 -3.5 l9 -3.5 z"
        fill={fill}
        stroke={colors.ink}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
