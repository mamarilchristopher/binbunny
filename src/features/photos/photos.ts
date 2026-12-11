import BinBunnyPhotos from '@modules/bin-bunny-photos';
import type { ImageSource } from 'expo-image';
import type { ImageRequireSource } from 'react-native';

import { demo } from '@/features/demo';

import type { PhotosApi } from './api';

export * from '@modules/bin-bunny-photos';
export type { PhotosApi } from './api';

/**
 * The native photo module. In the browser demo (web build only, see docs/DEMO.md) a stand-in
 * that serves drawn sample photos. Null when the installed development build was made before
 * the module existed: screens check for null and show `MissingModule`.
 */
export const photosModule: PhotosApi | null = BinBunnyPhotos ?? demo?.photos ?? null;

/** True in the browser demo, where the stand-in engine knows only its sample photos. */
export const isDemo = !BinBunnyPhotos && Boolean(demo);

/**
 * Where a tile loads its picture. On the phone, expo-image loads `ph://` addresses straight
 * from the photo library. In the browser demo, a drawn sample image.
 */
export function thumbnailSource(assetId: string): ImageSource | ImageRequireSource {
  return demo?.imageFor(assetId) ?? { uri: `ph://${assetId}` };
}

/**
 * True when the installed build has word search. A development build made before 2026-12-11
 * lacks it; the search screens then ask for a new build instead of crashing.
 */
export function hasSearch(module: PhotosApi | null): module is PhotosApi {
  return typeof module?.getSearchCounts === 'function' && typeof module?.getSearchAssets === 'function';
}

/** True when the installed build can report since-install numbers. */
export function hasStats(module: PhotosApi | null): module is PhotosApi {
  return typeof module?.getStats === 'function';
}

/** True when the installed build has Play fetch and the stash (added 2026-12-11). */
export function hasFetch(module: PhotosApi | null): module is PhotosApi {
  return (
    typeof module?.listFeedable === 'function' &&
    typeof module?.listKept === 'function' &&
    typeof module?.getFetchBest === 'function' &&
    typeof module?.saveFetchScore === 'function'
  );
}

/** True when the installed build can keep a picture for the haul card (added 2026-12-12). */
export function hasProfilePhoto(module: PhotosApi | null): module is PhotosApi {
  return typeof module?.getProfilePhoto === 'function' && typeof module?.setProfilePhoto === 'function';
}

/** True when the installed build can keep a name for the haul card (added 2026-12-12). */
export function hasCardName(module: PhotosApi | null): module is PhotosApi {
  return typeof module?.getCardName === 'function' && typeof module?.setCardName === 'function';
}

/** Longest name the haul card shows. */
export const CARD_NAME_MAX = 24;
