import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, fontSizes, spacing } from '@/theme/theme';

// M0 placeholder screen. To test live reload, change the line below,
// save, and watch the iPhone update within a few seconds.
const HELLO = 'Hello from the PC.';

export default function M0Screen() {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.center}>
        <Image
          source={require('@/assets/brand/logo/bin-bunny-mark-512.png')}
          style={styles.mark}
          contentFit="contain"
          accessibilityLabel="Bin Bunny peeking out of a blue bin"
        />
        <Text style={styles.title}>Bin Bunny</Text>
        <Text style={styles.body}>{HELLO}</Text>
        <Text style={styles.caption}>M0: development build</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.screen,
    gap: spacing.md,
  },
  mark: {
    width: 160,
    height: 160,
  },
  title: {
    color: colors.ink,
    fontSize: fontSizes.title,
    fontWeight: '700',
  },
  body: {
    color: colors.deepSlate,
    fontSize: fontSizes.bodyLarge,
    textAlign: 'center',
  },
  caption: {
    color: colors.slate,
    fontSize: fontSizes.caption,
  },
});
