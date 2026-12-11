import { useEffect, useMemo, useState } from 'react';

import { logFromApp } from '@/features/debug/logStore';
import { hasSearch, photosModule, type SearchCount } from '@/features/photos/photos';

import type { Word } from './words';

export type WordCounts = {
  /** Count, size and sample photos per word id. */
  counts: ReadonlyMap<string, SearchCount>;
  loading: boolean;
};

/** Counts for each word, refreshed whenever the module says packs changed (at most every 3 s). */
export function useWordCounts(words: Word[]): WordCounts {
  const [counts, setCounts] = useState<ReadonlyMap<string, SearchCount>>(() => new Map());
  // Without search in the build there is nothing to load.
  const [loading, setLoading] = useState(() => hasSearch(photosModule));
  // Words are rebuilt on each render; their ids and queries decide when to reload.
  const key = useMemo(() => JSON.stringify(words.map((word) => [word.id, word.query])), [words]);

  useEffect(() => {
    const module = photosModule;
    if (!hasSearch(module)) return;
    const list: Pick<Word, 'id' | 'query'>[] = JSON.parse(key).map(([id, query]: [string, Word['query']]) => ({
      id,
      query,
    }));
    let active = true;
    const load = () =>
      module
        .getSearchCounts(list.map((word) => word.query))
        .then((results) => {
          if (!active) return;
          setCounts(new Map(list.map((word, index) => [word.id, results[index] ?? { count: 0, bytes: 0, sampleIds: [] }])));
          setLoading(false);
        })
        .catch((error: unknown) => {
          logFromApp('error', `Loading word counts failed: ${String(error)}`);
          if (active) setLoading(false);
        });
    load();
    const subscription = module.addListener('onPacksChanged', load);
    return () => {
      active = false;
      subscription.remove();
    };
  }, [key]);

  return { counts, loading };
}
