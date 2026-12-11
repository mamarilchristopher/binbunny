import { useSyncExternalStore } from 'react';

import type { Pack } from '@/features/photos/photos';

/**
 * What happened since the app opened: snacks picked and skipped, and photos cleared. Kept in
 * memory only, so a new session starts fresh. Counts only, never photos. ("Snack" is what the
 * app calls a pack; code keeps the name pack.)
 */
export type Session = {
  /** Skipped pack ids, oldest first. Skipped packs go to the back of the queue. */
  skipped: string[];
  /**
   * Pack ids the person ticked, in the order ticked. Picked snacks open together in one
   * review grid. A pick leaves the list once it is cleared.
   */
  picked: string[];
  clearedCount: number;
  clearedBytes: number;
};

let session: Session = { skipped: [], picked: [], clearedCount: 0, clearedBytes: 0 };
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

/** The session as it is now, for code outside rendering. */
export function getSession(): Session {
  return session;
}

export function skipPack(packId: string) {
  update({ ...session, skipped: [...session.skipped.filter((id) => id !== packId), packId] });
}

/** Ticks or unticks a snack for the picked run. */
export function togglePick(packId: string) {
  const picked = session.picked.includes(packId)
    ? session.picked.filter((id) => id !== packId)
    : [...session.picked, packId];
  update({ ...session, picked });
}

/** Picks every snack given, in that order, for the people who want to move fast. */
export function pickAll(packIds: string[]) {
  update({ ...session, picked: [...packIds] });
}

/** Drops one snack from the picks, after it was cleared. */
export function unpick(packId: string) {
  if (session.picked.includes(packId)) {
    update({ ...session, picked: session.picked.filter((id) => id !== packId) });
  }
}

/** Unticks every snack. */
export function clearPicks() {
  if (session.picked.length > 0) update({ ...session, picked: [] });
}

/** Adds a confirmed clear to this session's totals. */
export function recordClear(count: number, bytes: number) {
  update({ ...session, clearedCount: session.clearedCount + count, clearedBytes: session.clearedBytes + bytes });
}

/** Picked snacks that still have photos, in the order ticked. */
export function picksLeft(packs: Pack[], picked: string[] = session.picked): Pack[] {
  return picked
    .map((id) => packs.find((pack) => pack.id === id))
    .filter((pack): pack is Pack => pack !== undefined && pack.count > 0);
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

