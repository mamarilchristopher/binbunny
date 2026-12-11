import { useSyncExternalStore } from 'react';

import type { SearchQuery } from '@/features/photos/photos';
import { SEARCH_MIN_AGE_DAYS, type Word } from '@/features/search/words';
import { useWordCounts } from '@/features/search/useWordCounts';

/**
 * The carrot easter egg (Chris, 2026-12-11; docs/DECISIONS.md, 80). Photos the phone's own scan
 * labels "carrot" become the Carrot snack, pinned at the top of the haul, and Bin Bunny begs for
 * them. It is a word search under the hood, with the same safety rails and the same last-week
 * rule, so it needs nothing new from the Swift module. "carrot" is in the published label list
 * for Apple's first image classifier.
 */
export const CARROT_SNACK_NAME = 'Carrot snack';

export const CARROT_QUERY: SearchQuery = { labels: ['carrot'], minConfidence: 0.35, minAgeDays: SEARCH_MIN_AGE_DAYS };

/**
 * The Carrot snack's line on the session receipt. Not `pack:`, because it is not one of the
 * phone's snacks, so it doesn't count as a snack eaten (the phone's own count agrees).
 */
export const CARROT_RECEIPT_KEY = 'carrots';

const CARROT_WORDS: Word[] = [{ id: 'carrots', name: CARROT_SNACK_NAME, query: CARROT_QUERY, alsoMatches: [] }];

export type CarrotSnack = { count: number; bytes: number; sampleIds: string[]; loading: boolean };

/** The Carrot snack's count, size and newest photos, refreshed as the scan goes. */
export function useCarrotSnack(): CarrotSnack {
  const { counts, loading } = useWordCounts(CARROT_WORDS);
  const found = counts.get('carrots');
  return { count: found?.count ?? 0, bytes: found?.bytes ?? 0, sampleIds: found?.sampleIds ?? [], loading };
}

/*
 * Begging. Chris's rule: keep it rare and short. It plays once when carrot photos turn up (the
 * count goes from none to some), again only when someone taps Bin Bunny, and never on a timer.
 * Remembered in memory for this app run, like the rest of the session.
 */
type Begging = {
  /** The last carrot count seen. */
  lastCount: number;
  /** Plays asked for so far: one each time carrots turned up, plus one per tap. */
  plays: number;
  /** The last play that finished. A play above this one is still to come. */
  done: number;
};

let begging: Begging = { lastCount: 0, plays: 0, done: 0 };
const listeners = new Set<() => void>();

function update(next: Begging) {
  begging = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useBegging(): Begging {
  return useSyncExternalStore(subscribe, () => begging);
}

/** Records the carrot count once it has loaded. Asks for a beg when carrots turn up. */
export function noteCarrotCount(count: number) {
  if (count === begging.lastCount) return;
  const turnedUp = begging.lastCount === 0 && count > 0;
  update({ ...begging, lastCount: count, plays: begging.plays + (turnedUp ? 1 : 0) });
}

/** A tap on Bin Bunny: one more beg, unless one is still playing. */
export function begAgain() {
  if (begging.plays > begging.done) return;
  update({ ...begging, plays: begging.plays + 1 });
}

/** The beg numbered `play` has finished, or was shown as a still. */
export function begDone(play: number) {
  if (play > begging.done) update({ ...begging, done: play });
}
