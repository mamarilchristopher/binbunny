import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ChevronRightIcon } from '@/components/icons';
import { PhotoTile } from '@/components/PhotoTile';
import { PickCircle } from '@/components/PickCircle';
import { packInfo } from '@/features/packs/catalog';
import type { Pack } from '@/features/photos/photos';
import { formatBytes, photos } from '@/lib/format';
import { border, colors, fonts, radius } from '@/theme/theme';

/**
 * A snack (pack) with its count, size and sample photos. Tapping opens the review grid.
 * With `onPick`, a tick at the left picks it to review with other snacks.
 */
export function PackRow({
  pack,
  onPress,
  picked = false,
  onPick,
}: {
  pack: Pack;
  onPress: (pack: Pack) => void;
  picked?: boolean;
  onPick?: (pack: Pack) => void;
}) {
  const info = packInfo(pack.id);
  return (
    <Pressable
      onPress={() => onPress(pack)}
      accessibilityRole="button"
      accessibilityLabel={`${info.name}, ${photos(pack.count)}, ${formatBytes(pack.bytes)}`}
      accessibilityHint="Opens the snack to review it"
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.top}>
        {onPick ? <PickCircle name={info.name} picked={picked} onToggle={() => onPick(pack)} /> : null}
        <View style={styles.text}>
          <Text style={styles.name}>{info.name}</Text>
          <Text style={styles.meta}>
            {photos(pack.count)}, {formatBytes(pack.bytes)}
          </Text>
        </View>
        <ChevronRightIcon />
      </View>
      {pack.sampleIds.length > 0 ? (
        <View style={styles.samples}>
          {pack.sampleIds.slice(0, 4).map((id) => (
            <PhotoTile key={id} id={id} size={52} />
          ))}
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    backgroundColor: colors.paper,
    borderWidth: border.width,
    borderColor: border.color,
    borderRadius: radius.card,
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 10,
  },
  pressed: { opacity: 0.85 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  text: { flex: 1 },
  name: { fontFamily: fonts.bodyExtraBold, fontSize: 17, color: colors.ink },
  meta: { fontFamily: fonts.body, fontSize: 14, color: colors.slate },
  samples: { flexDirection: 'row', gap: 6 },
});
