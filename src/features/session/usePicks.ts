import { router } from 'expo-router';

import type { Pack } from '@/features/photos/photos';
import { clearPicks, pickAll, picksLeft, togglePick, useSession } from '@/features/session/session';

/**
 * Picking snacks on the Scan and haul lists: tick one, Select all, and open the picks.
 * One pick opens its own review grid; two or more open together in one grid.
 */
export function usePicks(packs: Pack[]) {
  const { picked } = useSession();
  const live = picksLeft(packs, picked);
  const pickable = packs.filter((pack) => pack.count > 0);
  const allPicked = pickable.length > 0 && live.length === pickable.length;

  return {
    count: live.length,
    isPicked: (packId: string) => live.some((pack) => pack.id === packId),
    toggle: togglePick,
    allPicked,
    /** Select all, or unselect all once everything is picked. Biggest snacks first. */
    toggleAll: () => (allPicked ? clearPicks() : pickAll(pickable.map((pack) => pack.id))),
    canPick: pickable.length > 0,
    open: () => {
      if (live.length === 1) router.push({ pathname: '/pack/[id]', params: { id: live[0].id } });
      else if (live.length > 1) router.push('/picks');
    },
    label: `Munch ${live.length} picked ${live.length === 1 ? 'snack' : 'snacks'}`,
  };
}
