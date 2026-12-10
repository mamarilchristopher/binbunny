import { useCallback, useEffect, useMemo, useState } from 'react';

import { logFromApp } from '@/features/debug/logStore';
import { photosModule, type Pack } from '@/features/photos/photos';

export type PacksState = {
  /** Packs with at least one photo, biggest first. */
  packs: Pack[];
  totalCount: number;
  totalBytes: number;
  loading: boolean;
  refresh: () => Promise<void>;
};

function fetchPacks(): Promise<Pack[] | null> {
  if (!photosModule) return Promise.resolve(null);
  return photosModule.getPacks().catch((error: unknown) => {
    logFromApp('error', `Loading packs failed: ${String(error)}`);
    return null;
  });
}

/** Loads pack counts and reloads them whenever the module says packs changed. */
export function usePacks(): PacksState {
  const [all, setAll] = useState<Pack[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const result = await fetchPacks();
    if (result) setAll(result);
    setLoading(false);
  }, []);

  useEffect(() => {
    const module = photosModule;
    if (!module) return;
    let active = true;
    const apply = (result: Pack[] | null) => {
      if (!active) return;
      if (result) setAll(result);
      setLoading(false);
    };
    fetchPacks().then(apply);
    const subscription = module.addListener('onPacksChanged', () => {
      fetchPacks().then(apply);
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return useMemo(() => {
    const packs = all.filter((pack) => pack.count > 0).sort((a, b) => b.count - a.count);
    return {
      packs,
      totalCount: packs.reduce((sum, pack) => sum + pack.count, 0),
      totalBytes: packs.reduce((sum, pack) => sum + pack.bytes, 0),
      loading,
      refresh,
    };
  }, [all, loading, refresh]);
}
