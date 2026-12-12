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
} from '@modules/bin-bunny-photos';
import type { EventSubscription } from 'expo';
import type { ImageRequireSource } from 'react-native';

import type { PhotosApi } from '@/features/photos/api';

import { showDialog } from './dialog';
import { SAMPLES } from './samples';

/**
 * Browser-demo stand-in for the Swift photo module (docs/DEMO.md). Same functions and events,
 * but the "library" is the drawn sample photos in assets/demo, the scan is a timer, and
 * deleting only hides photos in this page. Nothing here runs in the iPhone app.
 */

const DAY = 86_400_000;
const LIBRARY_PHOTOS = 1_240;
const LIBRARY_SCREENSHOTS = 310;
const LIMITED_PHOTOS = 140;
const LIMITED_SCREENSHOTS = 36;
const SCAN_MS = 9_000;
const TICK_MS = 150;
/** Fetch leaves out the last 7 days, as Engine.fetchMinAgeDays does. */
const FETCH_MIN_AGE_DAYS = 7;

/** Minimum age per pack, as in PackRules.swift, so sample dates pass the same filters. */
const MIN_AGE_DAYS: Record<string, number> = {
  shopping_screenshots: 30,
  chat_screenshots: 30,
  receipts: 182,
  tickets: 182,
  codes: 30,
  menus: 0,
  documents: 182,
  signs: 0,
  blurry: 0,
  old_screenshots: 30,
};

type DemoAsset = Asset & {
  /** Null for a photo that only word search finds. */
  pack: string | null;
  screenshot: boolean;
  labels: string[];
  flags: string[];
  image: ImageRequireSource;
  /** Where in the scan Bin Bunny reaches this photo, from 0 to 1. */
  reachedAt: number;
  /** Part of the "photos I picked" set when access is limited. */
  picked: boolean;
};

type Listener = (event: never) => void;

/** Small fixed-seed random numbers, so every visit sees the same demo library. */
function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * The haul card picture the demo starts with: Chris's sample (2026-12-12). It is not one of the
 * library's photos, so it never shows in a snack, a search or Play fetch.
 */
const PROFILE_SAMPLE_ID = 'demo-profile';
const PROFILE_SAMPLE: ImageRequireSource = require('../../../assets/demo/profile-sample.jpg');

/** Every ninth photo was taken on today's date in an earlier year, for "on this day". */
const ON_THIS_DAY_EVERY = 9;

function onThisDay(now: number, yearsBack: number): number {
  const date = new Date(now);
  date.setFullYear(date.getFullYear() - yearsBack);
  date.setHours(10 + yearsBack, 15, 0, 0);
  return date.getTime();
}

function buildLibrary(now: number): DemoAsset[] {
  const random = seededRandom(20261211);
  return SAMPLES.map((sample, index) => {
    // A screenshot in no other pack sits in Old screenshots, as on the phone.
    const minAge = MIN_AGE_DAYS[sample.pack ?? (sample.screenshot ? 'old_screenshots' : '')] ?? 0;
    const ageDays = minAge + 10 + Math.floor(random() * 420);
    const bytes = sample.screenshot
      ? 180_000 + Math.floor(random() * 820_000)
      : 1_400_000 + Math.floor(random() * 2_900_000);
    return {
      id: `demo-${String(index + 1).padStart(3, '0')}`,
      createdAt:
        index % ON_THIS_DAY_EVERY === 4
          ? onThisDay(now, 1 + (index % 3))
          : now - ageDays * DAY - Math.floor(random() * DAY),
      width: sample.width,
      height: sample.height,
      bytes,
      pack: sample.pack,
      screenshot: sample.screenshot,
      labels: sample.labels,
      flags: sample.flags,
      image: sample.image,
      reachedAt: 0.04 + random() * 0.92,
      picked: index % 3 === 0,
    };
  });
}

export class DemoPhotos implements PhotosApi {
  private library: DemoAsset[] = buildLibrary(Date.now());
  private access: Access = 'notDetermined';
  private scanned = 0;
  private total = 0;
  private running = false;
  private metadataDone = false;
  private timer: ReturnType<typeof setInterval> | null = null;
  private ticks = 0;
  private trashed = new Set<string>();
  /** Library size at the first full-access metadata pass, as the phone records it once. */
  private firstPhotos: number | null = null;
  private firstCountedAt: number | null = null;
  /** In the order they were made, so the stash can list the latest first. */
  private decisions = new Map<string, Decision>();
  private fetchBest = 0;
  /** Snacks eaten: one per snack per feed, like the clears table on the phone. */
  private snacksEaten = 0;
  /** Chris's sample picture and name (2026-12-12), so the demo's haul card shows both at once. */
  private profilePhotoId: string | null = PROFILE_SAMPLE_ID;
  private cardName: string | null = 'Shrekky';
  private listeners = new Map<string, Set<Listener>>();

  constructor(private readonly usageText: string) {}

  imageFor(assetId: string): ImageRequireSource | undefined {
    if (assetId === PROFILE_SAMPLE_ID) return PROFILE_SAMPLE;
    return this.library.find((asset) => asset.id === assetId)?.image;
  }

  /** Used by the demo's stand-in for iOS Settings. */
  setAccess(access: Access) {
    if (access === this.access) return;
    this.pauseScan();
    this.access = access;
    this.scanned = 0;
    this.total = 0;
    this.metadataDone = false;
    this.emit('onPacksChanged', {});
  }

  // ---- events ----

  addListener<E extends keyof BinBunnyPhotosModuleEvents>(
    eventName: E,
    listener: BinBunnyPhotosModuleEvents[E],
  ): EventSubscription {
    const set = this.listeners.get(eventName) ?? new Set<Listener>();
    set.add(listener as Listener);
    this.listeners.set(eventName, set);
    return { remove: () => set.delete(listener as Listener) };
  }

  private emit<E extends keyof BinBunnyPhotosModuleEvents>(
    eventName: E,
    event: Parameters<BinBunnyPhotosModuleEvents[E]>[0],
  ) {
    this.listeners.get(eventName)?.forEach((listener) => (listener as (value: typeof event) => void)(event));
  }

  // ---- access ----

  getAccess(): Access {
    return this.access;
  }

  async requestAccess(): Promise<Access> {
    // Like iOS: the system prompt appears once. After that the answer stays until Settings.
    if (this.access !== 'notDetermined') return this.access;
    const choice = await showDialog({
      title: '“Bin Bunny” Would Like Full Access to Your Photo Library',
      message: this.usageText,
      buttons: [
        { id: 'limited', label: 'Limit Access…' },
        { id: 'full', label: 'Allow Full Access' },
        { id: 'denied', label: 'Don’t Allow', style: 'cancel' },
      ],
      note: 'iOS shows this prompt in the real app.',
    });
    this.access = choice === 'full' || choice === 'limited' ? choice : 'denied';
    return this.access;
  }

  // ---- library ----

  private visible(): DemoAsset[] {
    if (this.access !== 'full' && this.access !== 'limited') return [];
    return this.library.filter(
      (asset) => !this.trashed.has(asset.id) && (this.access === 'full' || asset.picked),
    );
  }

  async getLibrarySummary(): Promise<LibrarySummary> {
    const limited = this.access === 'limited';
    return {
      photos: (limited ? LIMITED_PHOTOS : LIBRARY_PHOTOS) - this.trashed.size,
      screenshots: limited ? LIMITED_SCREENSHOTS : LIBRARY_SCREENSHOTS,
    };
  }

  async listAssets(offset: number, limit: number): Promise<Asset[]> {
    return this.visible()
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(offset, offset + limit)
      .map(toAsset);
  }

  // ---- scan ----

  startScan(): void {
    if (this.running || this.access === 'denied' || this.access === 'notDetermined') return;
    this.total = this.access === 'limited' ? LIMITED_PHOTOS : LIBRARY_PHOTOS;
    if (this.scanned >= this.total) return;
    this.running = true;
    this.emit('onScanProgress', { scanned: this.scanned, total: this.total });
    // The metadata pass: screenshots show up first, before recognition reaches them.
    setTimeout(() => {
      this.metadataDone = true;
      if (this.firstPhotos === null && this.access === 'full') {
        this.firstPhotos = LIBRARY_PHOTOS;
        this.firstCountedAt = Date.now();
      }
      this.emit('onPacksChanged', {});
    }, 600);
    const step = Math.ceil(this.total / (SCAN_MS / TICK_MS));
    this.timer = setInterval(() => {
      this.scanned = Math.min(this.total, this.scanned + step);
      this.ticks += 1;
      this.emit('onScanProgress', { scanned: this.scanned, total: this.total });
      if (this.ticks % 4 === 0) this.emit('onPacksChanged', {});
      if (this.scanned >= this.total) {
        this.pauseScan();
        this.emit('onPacksChanged', {});
      }
    }, TICK_MS);
  }

  pauseScan(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.running = false;
  }

  getScanState(): ScanState {
    return { scanned: this.scanned, total: this.total, running: this.running };
  }

  // ---- packs ----

  /** One pack per photo, like the real engine. Screenshots sit in Old screenshots until recognised. */
  private packOf(asset: DemoAsset): string | null {
    if (this.decisions.has(asset.id)) return null;
    const progress = this.total > 0 ? this.scanned / this.total : 0;
    if (progress >= asset.reachedAt) return asset.pack ?? (asset.screenshot ? 'old_screenshots' : null);
    if (this.metadataDone && asset.screenshot) return 'old_screenshots';
    return null;
  }

  private packMembers(packId: string): DemoAsset[] {
    return this.visible()
      .filter((asset) => this.packOf(asset) === packId)
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  async getPacks(): Promise<Pack[]> {
    const ids = new Set(
      this.visible()
        .map((asset) => this.packOf(asset))
        .filter((id): id is string => id !== null),
    );
    return [...ids].map((id) => {
      const members = this.packMembers(id);
      return {
        id,
        count: members.length,
        bytes: members.reduce((sum, asset) => sum + asset.bytes, 0),
        sampleIds: members.slice(0, 4).map((asset) => asset.id),
      };
    });
  }

  async getPackAssets(packId: string, offset: number, limit: number): Promise<Asset[]> {
    return this.packMembers(packId).slice(offset, offset + limit).map(toAsset);
  }

  async setDecision(assetId: string, decision: Decision | null): Promise<void> {
    // Deleting first moves a changed decision to the end, like a new decided_at on the phone.
    this.decisions.delete(assetId);
    if (decision) this.decisions.set(assetId, decision);
    this.emit('onPacksChanged', {});
  }

  // ---- delete ----

  async trashAssets(assetIds: string[]): Promise<TrashResult> {
    const allowed = assetIds.filter(
      (id) => this.library.some((asset) => asset.id === id) && !this.trashed.has(id) && !this.decisions.has(id),
    );
    if (allowed.length === 0) return { status: 'failed', count: 0 };
    const choice = await showDialog({
      title:
        allowed.length === 1
          ? 'Allow “Bin Bunny” to delete this photo?'
          : `Allow “Bin Bunny” to delete ${allowed.length} photos?`,
      buttons: [
        { id: 'cancel', label: 'Don’t Allow', style: 'cancel' },
        { id: 'delete', label: 'Delete', style: 'destructive' },
      ],
      note: 'iOS asks this in the real app. In this demo nothing is deleted.',
    });
    if (choice !== 'delete') return { status: 'cancelled', count: 0 };
    const snacks = new Set(
      allowed
        .map((id) => this.library.find((asset) => asset.id === id))
        .map((asset) => (asset ? this.packOf(asset) : null))
        .filter((pack): pack is string => pack !== null),
    );
    this.snacksEaten += snacks.size;
    allowed.forEach((id) => this.trashed.add(id));
    this.emit('onPacksChanged', {});
    return { status: 'deleted', count: allowed.length };
  }

  async getStats(): Promise<Stats> {
    const cleared = this.library.filter((asset) => this.trashed.has(asset.id));
    return {
      firstPhotos: this.firstPhotos,
      firstCountedAt: this.firstCountedAt,
      photosNow: this.access === 'full' || this.access === 'limited' ? (await this.getLibrarySummary()).photos : 0,
      clearedCount: cleared.length,
      clearedBytes: cleared.reduce((sum, asset) => sum + asset.bytes, 0),
      snacksEaten: this.snacksEaten,
    };
  }

  async getSupportedLabels(): Promise<string[]> {
    return [...new Set(this.library.flatMap((asset) => asset.labels))].sort();
  }

  // ---- word search ----

  /** True once the scan has reached this photo, as when the phone has its labels and text flags. */
  private scannedYet(asset: DemoAsset): boolean {
    const progress = this.total > 0 ? this.scanned / this.total : 0;
    return progress >= asset.reachedAt;
  }

  /** Same rules as IndexStore.searchSQL: any part matches, rails on, newest first. */
  private searchMembers(query: SearchQuery): DemoAsset[] {
    const now = Date.now();
    const today = new Date(now);
    const labels = new Set(query.labels ?? []);
    const flags = new Set(query.flags ?? []);
    const cutoff = now - (query.minAgeDays ?? 0) * DAY;
    return this.visible()
      .filter((asset) => {
        if (this.decisions.has(asset.id) || asset.createdAt > cutoff) return false;
        const scanned = this.scannedYet(asset);
        if (!scanned && !(asset.screenshot && this.metadataDone)) return false;
        const taken = new Date(asset.createdAt);
        const sameDay =
          query.onThisDay === true &&
          taken.getMonth() === today.getMonth() &&
          taken.getDate() === today.getDate() &&
          taken.getFullYear() < today.getFullYear();
        if (sameDay) return true;
        if (!scanned) return false;
        return asset.labels.some((label) => labels.has(label)) || asset.flags.some((flag) => flags.has(flag));
      })
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  async getSearchCounts(queries: SearchQuery[]): Promise<SearchCount[]> {
    return queries.map((query) => {
      const members = this.searchMembers(query);
      return {
        count: members.length,
        bytes: members.reduce((sum, asset) => sum + asset.bytes, 0),
        sampleIds: members.slice(0, 4).map((asset) => asset.id),
      };
    });
  }

  async getSearchAssets(query: SearchQuery, offset: number, limit: number): Promise<Asset[]> {
    return this.searchMembers(query).slice(offset, offset + limit).map(toAsset);
  }

  // ---- fetch and the stash ----

  /** Same rules as IndexStore.feedableAssets: rails on, older than 7 days, not kept, newest first. */
  private feedable(): DemoAsset[] {
    const cutoff = Date.now() - FETCH_MIN_AGE_DAYS * DAY;
    return this.visible()
      .filter((asset) => {
        if (this.decisions.has(asset.id) || asset.createdAt > cutoff) return false;
        return this.scannedYet(asset) || (asset.screenshot && this.metadataDone);
      })
      .sort(newestFirst);
  }

  async listFeedable(beforeId: string | null, beforeCreatedAt: number | null, limit: number): Promise<Asset[]> {
    let members = this.feedable();
    if (beforeId !== null) {
      const at = this.library.find((asset) => asset.id === beforeId)?.createdAt ?? beforeCreatedAt;
      if (at !== null) {
        members = members.filter((asset) => asset.createdAt < at || (asset.createdAt === at && asset.id < beforeId));
      }
    }
    return members.slice(0, limit).map(toAsset);
  }

  async listKept(offset: number, limit: number): Promise<KeptPage> {
    const kept: DemoAsset[] = [];
    for (const [id, decision] of this.decisions) {
      const asset = this.library.find((item) => item.id === id);
      if (decision === 'keep' && asset && !this.trashed.has(id)) kept.unshift(asset);
    }
    return { total: kept.length, assets: kept.slice(offset, offset + limit).map(toAsset) };
  }

  async getFetchBest(): Promise<number> {
    return this.fetchBest;
  }

  async saveFetchScore(score: number): Promise<FetchScore> {
    const isNewBest = score > this.fetchBest;
    if (isNewBest) this.fetchBest = score;
    return { best: this.fetchBest, isNewBest };
  }

  // ---- haul card ----

  async getProfilePhoto(): Promise<string | null> {
    const id = this.profilePhotoId;
    if (id === PROFILE_SAMPLE_ID) return id;
    return id && !this.trashed.has(id) && this.library.some((asset) => asset.id === id) ? id : null;
  }

  async setProfilePhoto(assetId: string | null): Promise<void> {
    this.profilePhotoId = assetId || null;
  }

  async getCardName(): Promise<string | null> {
    return this.cardName;
  }

  async setCardName(name: string | null): Promise<void> {
    const trimmed = name?.trim() ?? '';
    this.cardName = trimmed ? trimmed : null;
  }
}

function toAsset({ id, createdAt, width, height, bytes }: DemoAsset): Asset {
  return { id, createdAt, width, height, bytes };
}

/** Newest first; ties by id, highest first, like ORDER BY created_at DESC, id DESC. */
function newestFirst(a: DemoAsset, b: DemoAsset): number {
  if (b.createdAt !== a.createdAt) return b.createdAt - a.createdAt;
  return a.id < b.id ? 1 : a.id > b.id ? -1 : 0;
}
