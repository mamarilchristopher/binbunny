import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { logFromApp } from '@/features/debug/logStore';
import { hasFetch, photosModule } from '@/features/photos/photos';

/**
 * The best fetch score and how many photos are in the stash, for the cards on the haul.
 * Read again each time the screen comes back into view, so a finished game or a photo taken
 * out of the stash shows at once. Null until read, or when the build has no fetch yet.
 */
export function useFetchInfo(): { best: number | null; stashed: number | null } {
  const [info, setInfo] = useState<{ best: number | null; stashed: number | null }>({ best: null, stashed: null });

  useFocusEffect(
    useCallback(() => {
      const module = photosModule;
      if (!hasFetch(module)) return;
      let active = true;
      Promise.all([module.getFetchBest(), module.listKept(0, 0)])
        .then(([best, kept]) => {
          if (active) setInfo({ best, stashed: kept.total });
        })
        .catch((error: unknown) => logFromApp('error', `Reading fetch info failed: ${String(error)}`));
      return () => {
        active = false;
      };
    }, []),
  );

  return info;
}
