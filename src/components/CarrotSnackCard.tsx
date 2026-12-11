import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BinBunny } from '@/components/BinBunny';
import { ChevronRightIcon } from '@/components/icons';
import { PhotoTile } from '@/components/PhotoTile';
import { begAgain, begDone, CARROT_SNACK_NAME, useBegging, type CarrotSnack } from '@/features/carrots/carrots';
import { formatBytes, photos } from '@/lib/format';
import { border, colors, fonts, radius } from '@/theme/theme';

const BUNNY = 76;

/**
 * The carrot easter egg's card, pinned at the top of the haul: a Carrot banner, Bin Bunny begging,
 * and the newest carrot photos. Tapping the card opens the Carrot snack; tapping Bin Bunny makes
 * it beg again. It begs on its own only once, when carrots turn up (src/features/carrots).
 */
export function CarrotSnackCard({ snack, onOpen }: { snack: CarrotSnack; onOpen: () => void }) {
  const { plays, done } = useBegging();
  const begging = plays > done;
  const label = `${CARROT_SNACK_NAME}, ${photos(snack.count)}, ${formatBytes(snack.bytes)}`;

  return (
    <View style={styles.card}>
      {/* Ink on Carrot, never white (BRAND.md). */}
      <View style={styles.banner}>
        <Text style={styles.bannerText}>Rare find: carrots!</Text>
      </View>
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint="Opens the carrot photos to review them"
        style={({ pressed }) => [styles.body, pressed && styles.pressed]}
      >
        <View style={styles.top}>
          <Pressable
            onPress={begAgain}
            accessibilityRole="button"
            accessibilityLabel="Bin Bunny, begging for carrots"
            accessibilityHint="Bin Bunny begs again"
            hitSlop={6}
          >
            <BinBunny
              state="idle"
              size={BUNNY}
              intro={begging ? 'begging' : undefined}
              replay={plays}
              onIntroEnd={() => begDone(plays)}
            />
          </Pressable>
          <View style={styles.text}>
            <Text style={styles.name}>{CARROT_SNACK_NAME}</Text>
            <Text style={styles.meta}>
              {photos(snack.count)}, {formatBytes(snack.bytes)}
            </Text>
            <Text style={styles.line}>I spotted carrots. Feed me, please?</Text>
          </View>
          <ChevronRightIcon />
        </View>
        {snack.sampleIds.length > 0 ? (
          <View style={styles.samples}>
            {snack.sampleIds.slice(0, 4).map((id) => (
              <PhotoTile key={id} id={id} size={52} />
            ))}
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.paper,
    borderWidth: border.width,
    borderColor: border.color,
    borderRadius: radius.card,
  },
  banner: {
    backgroundColor: colors.carrot,
    borderTopLeftRadius: radius.card - border.width,
    borderTopRightRadius: radius.card - border.width,
    borderBottomWidth: border.width,
    borderBottomColor: border.color,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  bannerText: { fontFamily: fonts.bodyExtraBold, fontSize: 14, color: colors.ink, letterSpacing: 0.3 },
  body: { paddingTop: 12, paddingBottom: 10, paddingHorizontal: 12, gap: 10 },
  pressed: { opacity: 0.85 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  text: { flex: 1, gap: 1 },
  name: { fontFamily: fonts.heading, fontSize: 22, lineHeight: 27, color: colors.ink },
  meta: { fontFamily: fonts.body, fontSize: 14, color: colors.slate },
  line: { fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 19, color: colors.ink },
  samples: { flexDirection: 'row', gap: 6 },
});
