import { useSyncExternalStore } from 'react';

import type { Pack } from '@/features/photos/photos';

/**
 * What happened since the app opened: snacks skipped and photos cleared. Kept in memory only,
 * so a new session starts fresh. Counts only, never photos. ("Snack" is what the app calls a
 * pack; code keeps the name pack.)
 */
export type Session = {
  /** Skipped pack ids, oldest first. Skipped packs go to the back of the queue. */
  skipped: string[];
  clearedCount: number;
  clearedBytes: number;
};

let session: Session = { skipped: [], clearedCount: 0, clearedBytes: 0 };
const listeners = new Set<() => void>();

function update(next: Session) {
  session = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSession(): Session {
  return useSyncExternalStore(subscribe, () => session);
}

export function skipPack(packId: string) {
  update({ ...session, skipped: [...session.skipped.filter((id) => id !== packId), packId] });
}

/** Adds a confirmed clear to this session's totals. */
export function recordClear(count: number, bytes: number) {
  update({ ...session, clearedCount: session.clearedCount + count, clearedBytes: session.clearedBytes + bytes });
}

/**
 * Packs to clean, in order: biggest first, skipped ones last in the order they were skipped.
 * Pass `skipped` from useSession() when rendering; it defaults to the current session.
 */
export function packQueue(packs: Pack[], exclude?: string, skipped: string[] = session.skipped): Pack[] {
  const skipRank = (id: string) => skipped.indexOf(id);
  return packs
    .filter((pack) => pack.count > 0 && pack.id !== exclude)
    .sort((a, b) => {
      const skipA = skipRank(a.id);
      const skipB = skipRank(b.id);
      if (skipA !== skipB) return skipA - skipB;
      return b.count - a.count;
    });
}

/** Bytes for a clear: exact when every selected photo went, otherwise in proportion. */
export function clearedBytes(selectedBytes: number, selected: number, deleted: number): number {
  if (selected <= 0) return 0;
  return deleted === selected ? selectedBytes : Math.round((selectedBytes * deleted) / selected);
}
