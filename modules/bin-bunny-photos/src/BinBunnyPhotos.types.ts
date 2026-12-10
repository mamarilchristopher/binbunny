/**
 * Types for the Bin Bunny photo module. The contract was frozen on 2026-12-11
 * (docs/DECISIONS.md). Every change to it costs a cloud build.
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

export type ScanState = { scanned: number; total: number; running: boolean };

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
