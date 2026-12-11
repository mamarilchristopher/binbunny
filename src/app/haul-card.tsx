import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, Text, View, type HostInstance } from 'react-native';

import { BackButton } from '@/components/BackButton';
import { PrimaryButton, SecondaryButton, TextButton } from '@/components/Button';
import { ShareIcon } from '@/components/icons';
import { InfoBanner } from '@/components/InfoBanner';
import { MissingModule } from '@/components/MissingModule';
import { Screen } from '@/components/Screen';
import { type } from '@/components/typography';
import { logFromApp } from '@/features/debug/logStore';
import { useFetchInfo } from '@/features/fetch/useFetchInfo';
import { hasProfilePhoto, isDemo, photosModule } from '@/features/photos/photos';
import { useStats } from '@/features/session/useStats';
import { FittedCard } from '@/features/share/FittedCard';
import { HaulCard, type HaulNumbers } from '@/features/share/HaulCard';
import { shareCard } from '@/features/share/shareCard';

/**
 * The haul card: since-install totals as a picture to share (design B, Chris 2026-12-12).
 * Made on the phone. The person can add one of their own photos as their picture.
 */
export default function HaulCardScreen() {
  const stats = useStats();
  const fetchInfo = useFetchInfo();
  const [pictureId, setPictureId] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const card = useRef<HostInstance>(null);
  const canPickPicture = hasProfilePhoto(photosModule);

  // Read again on return from the picker.
  useFocusEffect(
    useCallback(() => {
      const module = photosModule;
      if (!hasProfilePhoto(module)) return;
      let active = true;
      module
        .getProfilePhoto()
        .then((id) => {
          if (active) setPictureId(id);
        })
        .catch((error: unknown) => logFromApp('error', `Reading the card picture failed: ${String(error)}`));
      return () => {
        active = false;
      };
    }, []),
  );

  if (!photosModule) {
    return <MissingModule />;
  }
  const module = photosModule;

  const numbers: HaulNumbers | null = stats
    ? {
        munched: stats.clearedCount,
        galleryBefore: stats.firstPhotos,
        galleryNow: stats.photosNow,
        // A build made before 2026-12-12 has no snacksEaten.
        snacksEaten: stats.snacksEaten ?? 0,
        fetchBest: fetchInfo.best,
        since: stats.firstCountedAt,
      }
    : null;

  async function share() {
    setSharing(true);
    setNotice(null);
    try {
      const outcome = await shareCard(card);
      if (outcome === 'unavailable') {
        setNotice(
          isDemo
            ? 'On the iPhone this opens the share sheet with your card as a picture.'
            : 'This iPhone has no share sheet for pictures right now.',
        );
      }
    } catch (error) {
      logFromApp('error', `Sharing the haul card failed: ${String(error)}`);
      setNotice('I could not turn the card into a picture. Try again.');
    }
    setSharing(false);
  }

  async function removePicture() {
    if (!hasProfilePhoto(module)) return;
    try {
      await module.setProfilePhoto(null);
      setPictureId(null);
    } catch (error) {
      logFromApp('error', `Removing the card picture failed: ${String(error)}`);
    }
  }

  return (
    <Screen
      scroll
      footer={
        <>
          <PrimaryButton
            label="Share my haul card"
            icon={<ShareIcon />}
            onPress={share}
            busy={sharing}
            disabled={!numbers}
          />
          {canPickPicture ? (
            <SecondaryButton
              label={pictureId ? 'Change my picture' : 'Add my picture'}
              onPress={() => router.push('/pick-picture')}
            />
          ) : null}
          {pictureId ? <TextButton label="Remove my picture" onPress={removePicture} /> : null}
          <Text style={[type.caption, styles.center]}>
            {pictureId
              ? 'Your picture is on the card. It only leaves this iPhone if you share the card.'
              : 'Numbers only. Nothing leaves this iPhone unless you share it.'}
          </Text>
        </>
      }
    >
      <View style={styles.header}>
        <BackButton fallback="/report" />
        <Text style={[type.heading, styles.title]}>Your haul card</Text>
      </View>
      {notice ? <InfoBanner>{notice}</InfoBanner> : null}
      {numbers ? (
        <FittedCard>
          <HaulCard ref={card} numbers={numbers} pictureId={pictureId} />
        </FittedCard>
      ) : (
        <Text style={type.bodySmall}>Counting your haul…</Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { flex: 1 },
  center: { textAlign: 'center' },
});
