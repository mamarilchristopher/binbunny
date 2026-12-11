import { Image } from 'expo-image';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CheckIcon } from '@/components/icons';
import { thumbnailSource } from '@/features/photos/photos';
import { canvas } from '@/theme/extras';
import { border, colors, fonts, radius } from '@/theme/theme';

type Props = {
  id: string;
  size: number;
  /** Review mode: shows the selected tick or the Keep badge, and toggles on tap. */
  kept?: boolean;
  selectable?: boolean;
  onToggle?: (id: string) => void;
  /**
   * How an unselected photo looks. `keep` (packs): dimmed with a Keep badge. `plain` (word
   * search, where you pick what goes): an empty circle only.
   */
  unselected?: 'keep' | 'plain';
};

/**
 * A square photo from the library. On the phone the image comes from a `ph://` address,
 * loaded on the phone and cached in memory only. The browser demo shows a drawn sample.
 */
export const PhotoTile = memo(function PhotoTile({
  id,
  size,
  kept = false,
  selectable = false,
  onToggle,
  unselected = 'keep',
}: Props) {
  const image = (
    <Image
      source={thumbnailSource(id)}
      recyclingKey={id}
      cachePolicy="memory"
      contentFit="cover"
      transition={0}
      style={StyleSheet.absoluteFill}
      accessibilityIgnoresInvertColors
    />
  );

  if (!selectable) {
    return <View style={[styles.tile, { width: size, height: size }]}>{image}</View>;
  }

  return (
    <Pressable
      onPress={() => onToggle?.(id)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: !kept }}
      accessibilityLabel={
        unselected === 'plain'
          ? kept
            ? 'Photo not selected. Tap to select it.'
            : 'Photo selected. Tap to leave it out.'
          : kept
            ? 'Photo kept. Tap to feed it to Bin Bunny.'
            : 'Photo selected. Tap to keep it.'
      }
      style={[styles.tile, { width: size, height: size }]}
    >
      {image}
      {kept && unselected === 'plain' ? (
        <View style={[styles.mark, styles.markEmpty]} />
      ) : kept ? (
        <>
          <View style={[StyleSheet.absoluteFill, styles.keepWash]} />
          <View style={[styles.mark, styles.markEmpty]} />
          <View style={styles.keepBadge}>
            <Text style={styles.keepText}>Keep</Text>
          </View>
        </>
      ) : (
        <View style={[styles.mark, styles.markSelected]}>
          <CheckIcon />
        </View>
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  tile: {
    borderRadius: radius.photoTile,
    overflow: 'hidden',
    backgroundColor: canvas.tilePlaceholder,
  },
  keepWash: { backgroundColor: canvas.keepOverlay },
  mark: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: border.width,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markSelected: { backgroundColor: colors.binBlue, borderColor: colors.paper },
  markEmpty: { backgroundColor: colors.paper, borderColor: colors.ink },
  keepBadge: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    backgroundColor: colors.ink,
    borderRadius: 999,
    paddingVertical: 2,
    paddingHorizontal: 9,
  },
  keepText: { fontFamily: fonts.bodyExtraBold, fontSize: 12, color: colors.cream },
});
