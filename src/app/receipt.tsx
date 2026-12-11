import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View, type HostInstance } from 'react-native';

import { BackButton } from '@/components/BackButton';
import { PrimaryButton, TextButton } from '@/components/Button';
import { ShareIcon } from '@/components/icons';
import { InfoBanner } from '@/components/InfoBanner';
import { Screen } from '@/components/Screen';
import { type } from '@/components/typography';
import { logFromApp } from '@/features/debug/logStore';
import { isDemo } from '@/features/photos/photos';
import { snacksEatenThisSession, useSession } from '@/features/session/session';
import { FittedCard } from '@/features/share/FittedCard';
import { ReceiptCard, type ReceiptNumbers } from '@/features/share/ReceiptCard';
import { shareCard } from '@/features/share/shareCard';

/**
 * The snack receipt for this session (design C, Chris 2026-12-12): every snack, word and fetch
 * game munched since the app opened, as a picture to share. Numbers only.
 */
export default function Receipt() {
  const session = useSession();
  // When the receipt was opened, printed at its top.
  const [printed] = useState(() => Date.now());
  const [sharing, setSharing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const card = useRef<HostInstance>(null);

  const numbers: ReceiptNumbers = {
    lines: session.lines,
    total: session.clearedCount,
    snacksEaten: snacksEatenThisSession(session.lines),
    printed,
  };

  async function share() {
    setSharing(true);
    setNotice(null);
    try {
      const outcome = await shareCard(card);
      if (outcome === 'unavailable') {
        setNotice(
          isDemo
            ? 'On the iPhone this opens the share sheet with your receipt as a picture.'
            : 'This iPhone has no share sheet for pictures right now.',
        );
      }
    } catch (error) {
      logFromApp('error', `Sharing the receipt failed: ${String(error)}`);
      setNotice('I could not turn the receipt into a picture. Try again.');
    }
    setSharing(false);
  }

  const done = () => (router.canGoBack() ? router.back() : router.replace('/report'));

  return (
    <Screen
      scroll
      footer={
        <>
          <PrimaryButton
            label="Share my receipt"
            icon={<ShareIcon />}
            onPress={share}
            busy={sharing}
            disabled={session.clearedCount === 0}
          />
          <TextButton label="Done" onPress={done} />
          <Text style={[type.caption, styles.center]}>Numbers only. Sharing never includes a photo.</Text>
        </>
      }
    >
      <View style={styles.header}>
        <BackButton fallback="/report" />
        <Text style={[type.heading, styles.title]}>Your receipt</Text>
      </View>
      {notice ? <InfoBanner>{notice}</InfoBanner> : null}
      {session.clearedCount > 0 ? (
        <FittedCard>
          <ReceiptCard ref={card} numbers={numbers} />
        </FittedCard>
      ) : (
        <Text style={type.bodySmall}>Nothing munched yet this session. Feed me a snack first.</Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { flex: 1 },
  center: { textAlign: 'center' },
});
