import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';

import { SecondaryButton } from '@/components/Button';
import { ChevronLeftIcon } from '@/components/icons';
import { MissingModule } from '@/components/MissingModule';
import { Screen } from '@/components/Screen';
import { type } from '@/components/typography';
import { logFromApp, useLogs } from '@/features/debug/logStore';
import { photosModule } from '@/features/photos/photos';
import { useScanState } from '@/features/scan/useScanState';
import { formatCount } from '@/lib/format';
import { border, colors, fonts, radius } from '@/theme/theme';

const LEVEL_COLORS = {
  debug: colors.slate,
  info: colors.deepSlate,
  warn: colors.carrot,
  error: '#C62828',
} as const;

/**
 * Dev tools. There is no Xcode debugger in this setup, so Swift logs arrive here through
 * the onLog event. Nothing on this screen holds photo content.
 */
export default function Debug() {
  const scan = useScanState();
  const logs = useLogs();
  const [labels, setLabels] = useState<string[] | null>(null);

  if (!photosModule) {
    return <MissingModule />;
  }
  const module = photosModule;

  async function loadLabels() {
    try {
      setLabels(await module.getSupportedLabels());
    } catch (error) {
      logFromApp('error', `Label list failed: ${String(error)}`);
    }
  }

  async function shareLabels() {
    if (!labels) return;
    // Apple's label list, not anything from the library.
    await Share.share({ message: `iOS ${Platform.Version}: ${labels.length} labels\n${labels.join('\n')}` });
  }

  async function shareLogs() {
    const text = logs
      .slice()
      .reverse()
      .map((line) => `${new Date(line.at).toISOString()} ${line.level} ${line.message}`)
      .join('\n');
    await Share.share({ message: `Bin Bunny log, iOS ${Platform.Version}\n${text}` });
  }

  return (
    <Screen scroll gap={10}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back" style={styles.back}>
          <ChevronLeftIcon />
        </Pressable>
        <Text style={[type.heading, styles.title]}>Dev tools</Text>
      </View>

      <View style={styles.card}>
        <Text style={type.rowTitle}>iOS {String(Platform.Version)}</Text>
        <Text style={type.secondary}>Photo access: {module.getAccess()}</Text>
        <Text style={type.secondary}>
          Scan: {formatCount(scan.scanned)} of {formatCount(scan.total)}, {scan.running ? 'running' : 'stopped'}
        </Text>
      </View>

      <View style={styles.buttons}>
        <SecondaryButton label="Start scan" onPress={() => module.startScan()} disabled={scan.running} />
        <SecondaryButton label="Pause scan" onPress={() => module.pauseScan()} disabled={!scan.running} />
        <SecondaryButton label="Photo grid (M1 check)" onPress={() => router.push('/library')} />
        <SecondaryButton label="Clutter haul" onPress={() => router.push('/report')} />
        <SecondaryButton label="Show supported labels" onPress={loadLabels} />
        {labels ? <SecondaryButton label={`Share ${labels.length} labels`} onPress={shareLabels} /> : null}
        <SecondaryButton label="Share log" onPress={shareLogs} disabled={logs.length === 0} />
      </View>

      {labels ? (
        <View style={styles.card}>
          <Text style={type.rowTitle}>{labels.length} classifier labels</Text>
          <Text style={styles.mono}>{labels.join(', ')}</Text>
        </View>
      ) : null}

      <Text style={[type.sectionLabel, styles.section]}>Log, newest first</Text>
      <View style={styles.card}>
        {logs.length === 0 ? <Text style={type.secondary}>Nothing logged yet.</Text> : null}
        {logs.map((line, index) => (
          <Text key={`${line.at}-${index}`} style={[styles.mono, { color: LEVEL_COLORS[line.level] }]}>
            {new Date(line.at).toLocaleTimeString()} {line.message}
          </Text>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  back: {
    width: 44,
    height: 44,
    borderRadius: radius.row,
    backgroundColor: colors.paper,
    borderWidth: border.width,
    borderColor: border.color,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { flex: 1 },
  card: {
    backgroundColor: colors.paper,
    borderWidth: border.width,
    borderColor: colors.sandLine,
    borderRadius: radius.row,
    padding: 12,
    gap: 4,
  },
  buttons: { gap: 8 },
  section: { marginTop: 6 },
  mono: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: colors.deepSlate },
});
