import { useEffect, useState } from 'react';

import { logFromApp } from '@/features/debug/logStore';
import { photosModule } from '@/features/photos/photos';

let cached: ReadonlySet<string> | null = null;

/** The classifier labels this iOS version knows, loaded once per app run. */
export function useSupportedLabels(): ReadonlySet<string> {
  const [labels, setLabels] = useState<ReadonlySet<string>>(() => cached ?? new Set());

  useEffect(() => {
    if (cached || !photosModule) return;
    let active = true;
    photosModule
      .getSupportedLabels()
      .then((list) => {
        cached = new Set(list);
        if (active) setLabels(cached);
      })
      .catch((error: unknown) => logFromApp('error', `Loading classifier labels failed: ${String(error)}`));
    return () => {
      active = false;
    };
  }, []);

  return labels;
}
