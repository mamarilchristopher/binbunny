import { Image } from 'expo-image';
import type { Ref } from 'react';
import { StyleSheet, Text, View, type HostInstance } from 'react-native';
import Svg, { Line, Path } from 'react-native-svg';

import type { ReceiptLine } from '@/features/session/session';
import { formatCount } from '@/lib/format';
import { colors, fonts } from '@/theme/theme';

import { CARD_HEIGHT, CARD_WIDTH } from './cardSize';
import { Sparkle } from './Sparkle';

const MARK = require('@/assets/brand/logo/bin-bunny-mark-one-colour-ink-256.png');
const WORDMARK = require('@/assets/brand/logo/bin-bunny-wordmark-600.png');

const RECEIPT_WIDTH = 282;
/** Line items printed one by one; any more fold into "More snacks". */
const MAX_LINES = 6;

/** Teeth along the torn bottom edge: 28 teeth of 10 points across the 282-point receipt. */
const TEETH = (() => {
  const points = ['M1 0', 'L1 6'];
  for (let i = 1; i <= 28; i += 1) points.push(`L${1 + 10 * i} ${i % 2 ? 13 : 6}`);
  points.push('L281 0');
  return points.join(' ');
})();

const printedAt = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

export type ReceiptNumbers = {
  lines: ReceiptLine[];
  total: number;
  snacksEaten: number;
  /** When the receipt was made, in milliseconds since 1970. */
  printed: number;
};

/** Up to six lines, biggest first; the rest add up into one "More snacks" line. */
function printable(lines: ReceiptLine[]): ReceiptLine[] {
  const sorted = [...lines].sort((a, b) => b.count - a.count);
  if (sorted.length <= MAX_LINES) return sorted;
  const shown = sorted.slice(0, MAX_LINES - 1);
  const rest = sorted.slice(MAX_LINES - 1).reduce((sum, line) => sum + line.count, 0);
  return [...shown, { key: 'more', label: 'More snacks', count: rest }];
}

function Dashes() {
  return (
    <Svg width="100%" height={2} style={styles.rule}>
      <Line x1={0} y1={1} x2="100%" y2={1} stroke={colors.ink} strokeWidth={2} strokeDasharray="6,4" />
    </Svg>
  );
}

function Dots() {
  return (
    <View style={styles.leader}>
      <Svg width="100%" height={3}>
        <Line
          x1={2}
          y1={1.5}
          x2="100%"
          y2={1.5}
          stroke={colors.slate}
          strokeWidth={2}
          strokeDasharray="0.1,4"
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}

/**
 * The session receipt (design C, kept by Chris 2026-12-12 for single sessions): what this
 * session munched, line by line, as a story-sized picture. Numbers only, never a photo. Uses
 * the one-colour Ink mark, which the brand pack sets aside for receipts.
 */
export function ReceiptCard({ numbers, ref }: { numbers: ReceiptNumbers; ref?: Ref<HostInstance> }) {
  const { lines, total, snacksEaten, printed } = numbers;
  return (
    <View ref={ref} collapsable={false} style={styles.card}>
      <View style={styles.receipt}>
        <View style={styles.paper}>
          <Image source={MARK} style={styles.mark} contentFit="contain" accessibilityLabel="Bin Bunny" />
          <Image source={WORDMARK} style={styles.wordmark} contentFit="contain" accessibilityLabel="Bin Bunny" />
          <Text style={styles.heading}>SNACK RECEIPT</Text>
          <Text style={styles.date}>{printedAt.format(new Date(printed))}</Text>
          <Dashes />
          <View style={styles.items}>
            {printable(lines).map((line) => (
              <View key={line.key} style={styles.item}>
                <Text style={styles.itemLabel} numberOfLines={1}>
                  {line.label}
                </Text>
                <Dots />
                <Text style={styles.itemCount}>{formatCount(line.count)}</Text>
              </View>
            ))}
          </View>
          <Dashes />
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total munched</Text>
            <Text style={styles.totalNumber}>{formatCount(total)}</Text>
          </View>
          {snacksEaten > 0 ? (
            <View style={styles.extra}>
              <Text style={styles.extraText}>Snacks eaten</Text>
              <Text style={styles.extraText}>{formatCount(snacksEaten)}</Text>
            </View>
          ) : null}
          <Dashes />
          <Text style={styles.thanks}>Thanks for feeding me!</Text>
          <Text style={styles.paid}>PAID IN CLUTTER</Text>
        </View>
        <Svg width={RECEIPT_WIDTH} height={14} viewBox="0 0 282 14" style={styles.teeth}>
          <Path d={`${TEETH} Z`} fill={colors.paper} />
          <Path d={TEETH} fill="none" stroke={colors.ink} strokeWidth={2} strokeLinejoin="round" />
        </Svg>
      </View>
      <View style={[styles.sparkle, { left: 10, top: 18 }]}>
        <Sparkle size={34} fill={colors.paper} />
      </View>
      <View style={[styles.sparkle, { right: 8, top: 300 }]}>
        <Sparkle size={40} fill={colors.blush} />
      </View>
      <View style={[styles.sparkle, { left: 14, bottom: 12 }]}>
        <Sparkle size={28} fill={colors.paper} />
      </View>
      <View style={[styles.sparkle, { right: 44, bottom: 22 }]}>
        <Sparkle size={20} fill={colors.paper} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // A short receipt sits in the middle of the card; a long one fills it.
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    backgroundColor: colors.binBlue,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  receipt: { width: RECEIPT_WIDTH, transform: [{ rotate: '-2deg' }] },
  paper: {
    backgroundColor: colors.paper,
    borderWidth: 2,
    borderBottomWidth: 0,
    borderColor: colors.ink,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    paddingTop: 22,
    paddingHorizontal: 20,
    paddingBottom: 12,
    alignItems: 'center',
  },
  mark: { width: 56, height: 56 },
  // The wordmark PNG is 600 x 141.
  wordmark: { marginTop: 6, width: 94, height: 22 },
  heading: { marginTop: 10, fontFamily: fonts.bodyExtraBold, fontSize: 11, letterSpacing: 1.5, color: colors.ink },
  date: { marginTop: 2, fontFamily: fonts.bodyBold, fontSize: 11, lineHeight: 15, color: colors.slate },
  rule: { marginVertical: 12 },
  items: { width: '100%', gap: 6 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  itemLabel: { flexShrink: 1, fontFamily: fonts.bodyBold, fontSize: 13, lineHeight: 18, color: colors.ink },
  leader: { flex: 1, minWidth: 12, paddingTop: 6 },
  itemCount: { fontFamily: fonts.button, fontSize: 15, lineHeight: 19, color: colors.ink },
  totalRow: { width: '100%', flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  totalLabel: { fontFamily: fonts.heading, fontSize: 18, color: colors.ink },
  totalNumber: { fontFamily: fonts.heading, fontSize: 28, lineHeight: 34, color: colors.ink },
  extra: { width: '100%', marginTop: 6, flexDirection: 'row', justifyContent: 'space-between' },
  extraText: { fontFamily: fonts.bodySemiBold, fontSize: 12, lineHeight: 17, color: colors.deepSlate },
  thanks: { fontFamily: fonts.button, fontSize: 17, lineHeight: 22, color: colors.ink },
  paid: { marginTop: 4, fontFamily: fonts.bodyExtraBold, fontSize: 10, letterSpacing: 1.2, color: colors.slate },
  teeth: { marginTop: -1 },
  sparkle: { position: 'absolute' },
});
