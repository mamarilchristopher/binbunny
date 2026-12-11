/**
 * Types for the Bin Bunny photo module. The contract was frozen on 2026-12-11, and word search
 * was added the same day with Chris's approval (docs/DECISIONS.md, 53). Every change to it costs a
 * cloud build.
 */

export type Access = 'notDetermined' | 'denied' | 'restricted' | 'limited' | 'full';

export type Asset = {
  /** PhotoKit local identifier. */
  id: string;
  /** Milliseconds since 1970, like `Date.now()`. */
  createdAt: number;
  width: number;
  height: number;
  /** Bytes stored on the phone for this photo. 0 when iOS does not report it. */
  bytes: number;
};

export type Pack = {
  id: string;
  /** Photos in the pack after safety rails and the age filter. */
  count: number;
  bytes: number;
  /** Up to four newest photos, for previews. */
  sampleIds: string[];
};

export type LibrarySummary = { photos: number; screenshots: number };

/**
 * One word search. A photo matches when any part matches. Safety rails always apply.
 * The words and what each one searches live in src/features/search/words.ts.
 */
export type SearchQuery = {
  /** Classifier labels, as `getSupportedLabels()` lists them. */
  labels?: string[];
  /** A label counts at this confidence or more, 0 to 1. Default 0.35. */
  minConfidence?: number;
  /** Flags the scan saved: text words (TextFlags in Search.swift) and signal flags. */
  flags?: string[];
  /** Photos taken on today's date in an earlier year. */
  onThisDay?: boolean;
  /** Leave out photos newer than this. Default 0. */
  minAgeDays?: number;
};

/** Numbers for sharing. Counts only; nothing about any photo. */
export type Stats = {
  /** Photos in the library at the first full scan with full access. Null until then. */
  firstPhotos: number | null;
  /** When that count was taken, in milliseconds since 1970. */
  firstCountedAt: number | null;
  photosNow: number;
  /** Photos Bin Bunny sent to Recently Deleted since install, and their bytes. */
  clearedCount: number;
  clearedBytes: number;
  /**
   * Snacks eaten since install: one per snack per feed. Photos fed from Play fetch or word
   * search that belong to no snack do not count. Added 2026-12-12 (decision 76).
   */
  snacksEaten: number;
};

export type SearchCount = {
  count: number;
  bytes: number;
  /** Up to four newest photos, for previews. */
  sampleIds: string[];
};

export type ScanState = { scanned: number; total: number; running: boolean };

/** The stash: photos the user kept, most recently kept first. */
export type KeptPage = { total: number; assets: Asset[] };

/** A finished fetch session's score saved on the phone. */
export type FetchScore = { best: number; isNewBest: boolean };

export type Decision = 'keep' | 'never';

export type TrashStatus = 'deleted' | 'cancelled' | 'timeout' | 'failed';

export type TrashResult = { status: TrashStatus; count: number };

export type ScanProgressEvent = { scanned: number; total: number };

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export type LogEvent = { level: LogLevel; message: string };

export type BinBunnyPhotosModuleEvents = {
  onScanProgress: (event: ScanProgressEvent) => void;
  onPacksChanged: (event: Record<string, never>) => void;
  onLog: (event: LogEvent) => void;
};
