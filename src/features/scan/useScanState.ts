import { useEffect, useState } from 'react';

import { photosModule, type ScanState } from '@/features/photos/photos';

const EMPTY: ScanState = { scanned: 0, total: 0, running: false };

/** Live scan counters from `onScanProgress`, plus a light poll for the running flag. */
export function useScanState(): ScanState & { done: boolean } {
  const [state, setState] = useState<ScanState>(() => photosModule?.getScanState() ?? EMPTY);

  useEffect(() => {
    const module = photosModule;
    if (!module) return;
    const subscription = module.addListener('onScanProgress', () => {
      setState(module.getScanState());
    });
    const timer = setInterval(() => setState(module.getScanState()), 2000);
    return () => {
      subscription.remove();
      clearInterval(timer);
    };
  }, []);

  return { ...state, done: state.total > 0 && state.scanned >= state.total && !state.running };
}
