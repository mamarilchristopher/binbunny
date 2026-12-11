import { Pressable, StyleSheet } from 'react-native';

import { CheckIcon } from '@/components/icons';
import { border, colors } from '@/theme/theme';

/**
 * The tick for picking a snack. Empty when not picked; Bin blue with a check when picked,
 * like a selected photo. The touch area reaches 44 pt.
 */
export function PickCircle({ name, picked, onToggle }: { name: string; picked: boolean; onToggle: () => void }) {
  return (
    <Pressable
      onPress={onToggle}
      hitSlop={10}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: picked }}
      accessibilityLabel={`Pick ${name}`}
      style={[styles.circle, picked ? styles.picked : styles.empty]}
    >
      {picked ? <CheckIcon /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: border.width,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: { backgroundColor: colors.paper, borderColor: colors.ink },
  picked: { backgroundColor: colors.binBlue, borderColor: colors.ink },
});
