import { Pressable, StyleSheet, Text } from 'react-native';

import { formatCount, photos } from '@/lib/format';
import { border, colors, fonts } from '@/theme/theme';

type Props = {
  name: string;
  /** Photos found. Undefined while counting. */
  count?: number;
  onPress: () => void;
};

/** A word to search, with how many photos it finds. Blush chip with an Ink border (BRAND.md). */
export function WordChip({ name, count, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={count === undefined ? name : `${name}, ${photos(count)}`}
      accessibilityHint="Shows the photos for this word"
      hitSlop={4}
      style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
    >
      <Text style={styles.name}>{name}</Text>
      {count !== undefined ? <Text style={styles.count}>{formatCount(count)}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: colors.blush,
    borderWidth: border.width,
    borderColor: border.color,
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  name: { fontFamily: fonts.bodyExtraBold, fontSize: 15, color: colors.ink },
  count: { fontFamily: fonts.button, fontSize: 15, color: colors.ink, opacity: 0.7 },
});
