import { NativeModule, requireOptionalNativeModule } from 'expo';

import type {
  Access,
  Asset,
  BinBunnyPhotosModuleEvents,
  Decision,
  FetchScore,
  KeptPage,
  LibrarySummary,
  Pack,
  ScanState,
  SearchCount,
  SearchQuery,
  Stats,
  TrashResult,
} from './BinBunnyPhotos.types';

declare class BinBunnyPhotosModule extends NativeModule<BinBunnyPhotosModuleEvents> {
  getAccess(): Access;
  requestAccess(): Promise<Access>;
  getLibrarySummary(): Promise<LibrarySummary>;
  /** Newest first. */
  listAssets(offset: number, limit: number): Promise<Asset[]>;
  /** Resumes where it stopped. */
  startScan(): void;
  pauseScan(): void;
  getScanState(): ScanState;
  getPacks(): Promise<Pack[]>;
  getPackAssets(packId: string, offset: number, limit: number): Promise<Asset[]>;
  setDecision(assetId: string, decision: Decision | null): Promise<void>;
  /** The only way the app deletes. iOS shows its own confirmation; photos go to Recently Deleted. */
  trashAssets(assetIds: string[]): Promise<TrashResult>;
  getSupportedLabels(): Promise<string[]>;
  /** One result per query, in the same order. */
  getSearchCounts(queries: SearchQuery[]): Promise<SearchCount[]>;
  /** Newest first. */
  getSearchAssets(query: SearchQuery, offset: number, limit: number): Promise<Asset[]>;
  /** Since-install numbers for sharing. Added 2026-12-11 with Chris's approval (decision 64). */
  getStats(): Promise<Stats>;
  /**
   * Play fetch, added 2026-12-11 with Chris's approval (decision 75). Photos fetch may show,
   * newest first: same safety rails as snacks, older than 7 days, not kept. Pass the last photo
   * already dealt (its id and createdAt) to get the ones after it, or nulls to start.
   */
  listFeedable(beforeId: string | null, beforeCreatedAt: number | null, limit: number): Promise<Asset[]>;
  /** The stash: kept photos, most recently kept first, and how many. `setDecision(id, null)` takes one out. */
  listKept(offset: number, limit: number): Promise<KeptPage>;
  /** The most photos fed in one fetch session. 0 before the first. */
  getFetchBest(): Promise<number>;
  /** Saves a finished session's score; says whether it beat the best. */
  saveFetchScore(score: number): Promise<FetchScore>;
}

/**
 * The native module, or null when the installed development build predates it.
 * In that case the app asks for a new build instead of crashing.
 */
export default requireOptionalNativeModule<BinBunnyPhotosModule>('BinBunnyPhotos');
