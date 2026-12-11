import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ChevronLeftIcon, SearchIcon, ShieldIcon } from '@/components/icons';
import { InfoBanner } from '@/components/InfoBanner';
import { MissingModule } from '@/components/MissingModule';
import { Screen } from '@/components/Screen';
import { type } from '@/components/typography';
import { WordChip } from '@/components/WordChip';
import { hasSearch, isDemo, photosModule } from '@/features/photos/photos';
import { useScanState } from '@/features/scan/useScanState';
import { useSupportedLabels } from '@/features/search/useSupportedLabels';
import { useWordCounts } from '@/features/search/useWordCounts';
import { allWords, matchWords, type Word } from '@/features/search/words';
import { formatCount } from '@/lib/format';
import { border, colors, fonts, radius } from '@/theme/theme';

/**
 * Search by word: the "words to search" list as suggestions with counts, and a field that
 * finds a word or a classifier label by name. Everything runs on the phone.
 */
export default function Search() {
  const scan = useScanState();
  const [text, setText] = useState('');
  const supportedLabels = useSupportedLabels();
  const suggestions = useMemo(() => allWords(), []);
  const typed = useMemo(() => matchWords(text, supportedLabels), [text, supportedLabels]);
  const shown = useMemo(() => {
    // Count the typed matches too, so a label typed by name shows its count.
    const extra = typed.filter((word) => !suggestions.some((candidate) => candidate.id === word.id));
    return [...suggestions, ...extra];
  }, [suggestions, typed]);
  const { counts, loading } = useWordCounts(shown);

  if (!hasSearch(photosModule)) {
    return <MissingModule />;
  }

  const open = (word: Word) => router.push({ pathname: '/word/[id]', params: { id: word.id } });
  const countOf = (word: Word) => counts.get(word.id)?.count;
  const found = suggestions
    .filter((word) => (countOf(word) ?? 0) > 0)
    .sort((a, b) => (countOf(b) ?? 0) - (countOf(a) ?? 0));
  const empty = suggestions.filter((word) => !loading && (countOf(word) ?? 0) === 0);
  const searching = text.trim().length > 0;

  return (
    <Screen scroll gap={14}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back" style={styles.back}>
          <ChevronLeftIcon />
        </Pressable>
        <Text style={[type.heading, styles.title]}>Search by word</Text>
      </View>

      <View style={styles.field}>
        <SearchIcon />
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Type a word, like receipt or dog"
          placeholderTextColor={colors.slate}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
          accessibilityLabel="Search by word"
          style={styles.input}
        />
      </View>

      {!scan.done && scan.total > 0 ? (
        <InfoBanner>
          {`Still rummaging: ${formatCount(scan.scanned)} of ${formatCount(scan.total)} checked. Counts grow as I go.`}
        </InfoBanner>
      ) : null}

      {searching ? (
        typed.length > 0 ? (
          <View style={styles.chips}>
            {typed.map((word) => (
              <WordChip key={word.id} name={word.name} count={countOf(word)} onPress={() => open(word)} />
            ))}
          </View>
        ) : (
          <Text style={type.bodySmall}>
            {isDemo
              ? 'This demo only knows the things in its sample photos. On your iPhone, Bin Bunny knows about 1,300 things, like beach and bird.'
              : 'I don’t know that word yet. Try one of the words below, or the name of a thing, like “bicycle”.'}
          </Text>
        )
      ) : null}

      <Text style={type.sectionLabel}>{searching ? 'Words to try' : 'Words people clear'}</Text>
      {loading ? (
        <Text style={type.secondary}>Counting…</Text>
      ) : found.length > 0 ? (
        <View style={styles.chips}>
          {found.map((word) => (
            <WordChip key={word.id} name={word.name} count={countOf(word)} onPress={() => open(word)} />
          ))}
        </View>
      ) : (
        <Text style={type.secondary}>No photos match these words yet.</Text>
      )}

      {empty.length > 0 ? (
        <Text style={type.caption}>
          {`Nothing found yet for ${empty.map((word) => word.name).join(', ')}.`}
        </Text>
      ) : null}

      <InfoBanner icon={<ShieldIcon />}>
        Searched on this phone. Faces, favourites, albums and the last week are skipped.
      </InfoBanner>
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
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 52,
    paddingHorizontal: 14,
    borderRadius: radius.row,
    backgroundColor: colors.paper,
    borderWidth: border.width,
    borderColor: border.color,
  },
  // The field's own Ink border shows focus, so no extra outline (the browser demo draws one).
  input: { flex: 1, fontFamily: fonts.bodyBold, fontSize: 17, color: colors.ink, paddingVertical: 12, outlineWidth: 0 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
