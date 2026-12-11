import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/theme/theme';

import { answerDialog, showDialog, useCurrentDialog, type DialogButton } from './dialog';

// The stand-in dialogs copy iOS, so they use the system font and iOS colours, not the brand.
const SYSTEM_FONT = '-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI", Roboto, sans-serif';
const IOS_BLUE = '#007AFF';
const IOS_RED = '#FF3B30';

async function restart() {
  const choice = await showDialog({
    title: 'Start the demo again?',
    message: 'Every sample photo comes back and the scan starts over.',
    buttons: [
      { id: 'cancel', label: 'Cancel', style: 'cancel' },
      { id: 'restart', label: 'Restart' },
    ],
  });
  if (choice === 'restart') globalThis.location?.reload();
}

/** Browser demo only: a strip that says it is a demo, the app, and the stand-in iOS dialogs. */
export function DemoFrame({ children }: { children: ReactNode }) {
  return (
    <View style={styles.root}>
      <View style={styles.strip}>
        <Text style={styles.stripText} numberOfLines={1}>
          Demo with made-up sample photos
        </Text>
        <Pressable onPress={restart} accessibilityRole="button" hitSlop={10}>
          <Text style={styles.stripLink}>Restart</Text>
        </Pressable>
      </View>
      <View style={styles.app}>{children}</View>
      <DialogHost />
    </View>
  );
}

function DialogHost() {
  const dialog = useCurrentDialog();
  if (!dialog) return null;
  const stacked = dialog.buttons.length !== 2;
  return (
    <View style={styles.overlay} accessibilityViewIsModal>
      <View style={styles.alert} accessibilityRole="alert">
        <View style={styles.body}>
          <Text style={styles.title}>{dialog.title}</Text>
          {dialog.message ? <Text style={styles.message}>{dialog.message}</Text> : null}
        </View>
        <View style={stacked ? styles.column : styles.row}>
          {dialog.buttons.map((button, index) => (
            <AlertButton key={button.id} button={button} divider={stacked ? 'top' : index > 0 ? 'left' : 'top'} />
          ))}
        </View>
      </View>
      {dialog.note ? <Text style={styles.note}>{dialog.note}</Text> : null}
    </View>
  );
}

function AlertButton({ button, divider }: { button: DialogButton; divider: 'top' | 'left' }) {
  return (
    <Pressable
      onPress={() => answerDialog(button.id)}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        divider === 'left' ? styles.dividerLeft : styles.dividerTop,
        pressed && styles.pressed,
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          button.style === 'destructive' && styles.destructive,
          button.style === 'cancel' && styles.cancel,
        ]}
      >
        {button.label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: colors.ink,
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  stripText: { flex: 1, fontFamily: fonts.bodyBold, fontSize: 13, color: colors.cream },
  stripLink: { fontFamily: fonts.bodyExtraBold, fontSize: 13, color: colors.blush },
  app: { flex: 1 },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 14,
  },
  alert: {
    width: 270,
    borderRadius: 14,
    backgroundColor: 'rgba(242,242,247,0.98)',
    overflow: 'hidden',
  },
  body: { paddingTop: 20, paddingBottom: 18, paddingHorizontal: 16, gap: 4 },
  title: { fontFamily: SYSTEM_FONT, fontSize: 17, fontWeight: '600', textAlign: 'center', color: '#000' },
  message: { fontFamily: SYSTEM_FONT, fontSize: 13, lineHeight: 18, textAlign: 'center', color: '#000' },
  row: { flexDirection: 'row' },
  column: { flexDirection: 'column' },
  button: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  dividerTop: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(60,60,67,0.36)' },
  dividerLeft: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(60,60,67,0.36)',
  },
  pressed: { backgroundColor: 'rgba(0,0,0,0.06)' },
  buttonText: { fontFamily: SYSTEM_FONT, fontSize: 17, color: IOS_BLUE },
  destructive: { color: IOS_RED },
  cancel: { fontWeight: '600' },
  note: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    color: colors.cream,
    textAlign: 'center',
    maxWidth: 270,
  },
});
