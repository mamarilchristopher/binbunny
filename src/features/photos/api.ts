import type BinBunnyPhotos from '@modules/bin-bunny-photos';

type NativePhotos = NonNullable<typeof BinBunnyPhotos>;

/**
 * The part of the photo module that the screens use. The native module provides it on the
 * phone; the browser demo provides a stand-in with the same shape (docs/DEMO.md).
 */
export type PhotosApi = Pick<
  NativePhotos,
  | 'getAccess'
  | 'requestAccess'
  | 'getLibrarySummary'
  | 'listAssets'
  | 'startScan'
  | 'pauseScan'
  | 'getScanState'
  | 'getPacks'
  | 'getPackAssets'
  | 'setDecision'
  | 'trashAssets'
  | 'getSupportedLabels'
  | 'getSearchCounts'
  | 'getSearchAssets'
  | 'getStats'
  | 'listFeedable'
  | 'listKept'
  | 'getFetchBest'
  | 'saveFetchScore'
  | 'getProfilePhoto'
  | 'setProfilePhoto'
  | 'getCardName'
  | 'setCardName'
  | 'addListener'
>;
