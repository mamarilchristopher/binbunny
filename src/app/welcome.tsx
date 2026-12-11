import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BinBunny } from '@/components/BinBunny';
import { PrimaryButton } from '@/components/Button';
import { CheckCircleIcon, ClockIcon, LockIcon } from '@/components/icons';
import { MissingModule } from '@/components/MissingModule';
import { Screen } from '@/components/Screen';
import { type } from '@/components/typography';
import { logFromApp } from '@/features/debug/logStore';
import { photosModule } from '@/features/photos/photos';
import { canvas } from '@/theme/extras';
import { border, colors, radius } from '@/theme/theme';

const PROMISES = [
  { icon: <LockIcon />, title: 'Stays on your phone', text: 'Photos are never uploaded. No account.' },
  { icon: <CheckCircleIcon />, title: 'You confirm every delete', text: 'Nothing goes without your tap.' },
  { icon: <ClockIcon />, title: '30 days to change your mind', text: 'Munched photos wait in Recently Deleted.' },
];

/** Screen 1, Welcome: Bin Bunny and its three promises, then the iOS photo-access request. */
export default function Welcome() {
  const [asking, setAsking] = useState(false);

  if (!photosModule) {
    return <MissingModule />;
  }
  const module = photosModule;

  async function askForAccess() {
    setAsking(true);
    try {
      const access = await module.requestAccess();
      logFromApp('info', `Photo access: ${access}`);
      router.replace(access === 'full' ? '/scan' : '/access');
    } catch (error) {
      logFromApp('error', `Photo access request failed: ${String(error)}`);
      setAsking(false);
    }
  }

  return (
    <Screen
      scroll
      gap={14}
      footer={
        <>
          <PrimaryButton label="Let Bin Bunny look" onPress={askForAccess} busy={asking} />
          <Text style={[type.caption, styles.center]}>
            Next, iOS asks for photo access. Choose Full Access so no clutter is missed.
          </Text>
        </>
      }
    >
      <View style={styles.dots} accessibilityLabel="Step 1 of 3">
        <View style={[styles.dot, styles.dotActive]} />
        <View style={styles.dot} />
        <View style={styles.dot} />
      </View>
      <View style={styles.mascot}>
        <BinBunny state="idle" intro="hello" size={176} />
      </View>
      <Text style={[type.title, styles.center, styles.headline]}>Meet Bin Bunny</Text>
      <Text style={[type.body, styles.center]}>
        {/* No-break spaces keep "what goes. It munches." on one line, so "munches." never sits alone. */}
        {
          'It rummages through your photos for clutter, like old screenshots, receipts, blurred photos and sometimes carrots! You pick what\u00A0goes.\u00A0It\u00A0munches.'
        }
      </Text>
      <View style={styles.promises}>
        {PROMISES.map((promise) => (
          <View key={promise.title} style={styles.promise}>
            <View style={styles.promiseIcon}>{promise.icon}</View>
            <View style={styles.promiseText}>
              <Text style={type.strong}>{promise.title}</Text>
              <Text style={type.secondary}>{promise.text}</Text>
            </View>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  headline: { fontSize: 36, lineHeight: 40 },
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center' },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: canvas.dotInactive },
  dotActive: { width: 22, backgroundColor: colors.ink },
  mascot: { alignItems: 'center' },
  promises: { gap: 12, marginTop: 6 },
  promise: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  promiseIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.row,
    backgroundColor: colors.paper,
    borderWidth: border.width,
    borderColor: border.color,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promiseText: { flex: 1 },
});
