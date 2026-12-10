import { StyleSheet, Text } from 'react-native';

import { BinBunny } from '@/components/BinBunny';
import { Screen } from '@/components/Screen';
import { type } from '@/components/typography';

/** Shown when the installed development build predates the photo module. */
export function MissingModule() {
  return (
    <Screen style={styles.center}>
      <BinBunny state="asleep" size={140} />
      <Text style={[type.heading, styles.centerText]}>This build has no photo engine yet</Text>
      <Text style={[type.body, styles.centerText]}>
        The code on the PC needs a newer development build. Run a new EAS development build, install
        it, and open Bin Bunny again.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  centerText: { textAlign: 'center' },
});
