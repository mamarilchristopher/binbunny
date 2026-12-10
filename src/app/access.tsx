import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, StyleSheet, Text, View } from 'react-native';

import { BinBunny } from '@/components/BinBunny';
import { PrimaryButton, SecondaryButton } from '@/components/Button';
import { MissingModule } from '@/components/MissingModule';
import { Screen } from '@/components/Screen';
import { type } from '@/components/typography';
import { photosModule, type Access } from '@/features/photos/photos';

/** Explainer for limited or denied photo access, with a button to Settings. */
export default function AccessExplainer() {
  const [access, setAccess] = useState<Access>(() => photosModule?.getAccess() ?? 'denied');

  const recheck = useCallback(() => {
    if (!photosModule) return;
    const current = photosModule.getAccess();
    setAccess(current);
    if (current === 'full') {
      router.replace('/scan');
    }
  }, []);

  useEffect(() => {
    // Coming back from Settings: check again.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') recheck();
    });
    return () => subscription.remove();
  }, [recheck]);

  if (!photosModule) {
    return <MissingModule />;
  }

  const limited = access === 'limited';
  const restricted = access === 'restricted';

  return (
    <Screen
      style={styles.center}
      footer={
        <>
          {!restricted ? (
            <PrimaryButton label="Open Settings" onPress={() => Linking.openSettings()} />
          ) : null}
          {limited ? (
            <SecondaryButton
              label="Continue with the photos I picked"
              onPress={() => router.replace('/scan')}
            />
          ) : null}
        </>
      }
    >
      <BinBunny state="asleep" size={150} />
      <Text style={[type.heading, styles.text]}>
        {limited ? 'Bin Bunny can only see the photos you picked' : 'Bin Bunny can’t see your photos'}
      </Text>
      <Text style={[type.body, styles.text]}>
        {restricted
          ? 'Photo access is blocked on this iPhone, for example by Screen Time. Bin Bunny needs it to find clutter.'
          : 'Bin Bunny looks through the photos on this iPhone to find clutter such as old screenshots and receipts. Nothing is uploaded.'}
      </Text>
      {!restricted ? (
        <View style={styles.steps}>
          <Text style={[type.bodySmall, styles.text]}>
            In Settings, tap Photos, then choose Full Access.
          </Text>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  text: { textAlign: 'center' },
  steps: { marginTop: 4 },
});
