import { StyleSheet, Text, View } from 'react-native';

import { BinBunny, type BunnyState } from '@/components/BinBunny';
import { border, colors, fonts } from '@/theme/theme';

/** Bin Bunny with a line of speech, as on the Report and Home artboards. */
export function SpeechBubble({ text, state = 'idle' }: { text: string; state?: BunnyState }) {
  return (
    <View style={styles.row}>
      <BinBunny state={state} size={64} />
      <View style={styles.bubble}>
        <Text style={styles.text}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bubble: {
    flex: 1,
    backgroundColor: colors.paper,
    borderWidth: border.width,
    borderColor: border.color,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderBottomRightRadius: 18,
    borderBottomLeftRadius: 4,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  text: { fontFamily: fonts.bodyBold, fontSize: 15, lineHeight: 20, color: colors.ink },
});
