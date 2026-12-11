import { useEffect, useState } from 'react';

import { logFromApp } from '@/features/debug/logStore';
import { hasStats, photosModule, type Stats } from '@/features/photos/photos';

/**
 * Since-install numbers from the phone: the library at the first full scan, now, and
 * everything cleared. Null on a build without getStats or until the first answer.
 * Reloads when packs change, which includes after every clear.
 */
export function useStats(): Stats | null {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    const module = photosModule;
    if (!hasStats(module)) return;
    let active = true;
    const load = () => {
      module
        .getStats()
        .then((result) => {
          if (active) setStats(result);
        })
        .catch((error: unknown) => logFromApp('error', `Loading stats failed: ${String(error)}`));
    };
    load();
    const subscription = module.addListener('onPacksChanged', load);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return stats;
}
