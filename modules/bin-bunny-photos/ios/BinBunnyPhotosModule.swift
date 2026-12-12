import ExpoModulesCore
import Photos

/// The Bin Bunny photo module. Contract (frozen 2026-12-12; word search, getStats, fetch, the
/// stash, the haul card and its name added with Chris's approval, decisions 53, 64, 75, 76 and
/// 80 in docs/DECISIONS.md):
///
///   getAccess(): Access
///   requestAccess(): Promise<Access>
///   getLibrarySummary(): Promise<{ photos, screenshots }>
///   listAssets(offset, limit): Promise<Asset[]>        newest first
///   startScan(): void                                   resumes where it stopped
///   pauseScan(): void
///   getScanState(): { scanned, total, running }
///   getPacks(): Promise<Pack[]>                         { id, count, bytes, sampleIds }
///   getPackAssets(packId, offset, limit): Promise<Asset[]>
///   setDecision(assetId, 'keep' | 'never' | null): Promise<void>
///   trashAssets(assetIds): Promise<{ status, count }>
///   getSupportedLabels(): Promise<string[]>
///   getSearchCounts(queries): Promise<{ count, bytes, sampleIds }[]>   added 2026-12-11
///   getSearchAssets(query, offset, limit): Promise<Asset[]>             added 2026-12-11
///   getStats(): Promise<{ firstPhotos, firstCountedAt, photosNow, clearedCount, clearedBytes, snacksEaten }>   added 2026-12-11, snacksEaten 2026-12-12
///   listFeedable(beforeId, beforeCreatedAt, limit): Promise<Asset[]>    added 2026-12-11 (fetch)
///   listKept(offset, limit): Promise<{ total, assets }>                  added 2026-12-11 (the stash)
///   getFetchBest(): Promise<number>                                      added 2026-12-11
///   saveFetchScore(score): Promise<{ best, isNewBest }>                  added 2026-12-11
///   getProfilePhoto(): Promise<string | null>                           added 2026-12-12 (haul card)
///   setProfilePhoto(assetId | null): Promise<void>                       added 2026-12-12 (haul card)
///   getCardName(): Promise<string | null>                                added 2026-12-12 (haul card name, decision 80)
///   setCardName(name | null): Promise<void>                              added 2026-12-12 (haul card name, decision 80)
///   events: onScanProgress { scanned, total }, onPacksChanged {}, onLog { level, message }
public class BinBunnyPhotosModule: Module {
  public func definition() -> ModuleDefinition {
    Name("BinBunnyPhotos")

    Events("onScanProgress", "onPacksChanged", "onLog")

    OnCreate {
      Engine.shared.attach(owner: self) { [weak self] name, body in
        self?.sendEvent(name, body)
      }
    }

    OnDestroy {
      Engine.shared.detach(owner: self)
    }

    Function("getAccess") { () -> String in
      Library.accessString(Library.currentStatus)
    }

    AsyncFunction("requestAccess") { (promise: Promise) in
      PHPhotoLibrary.requestAuthorization(for: .readWrite) { status in
        if status == .authorized || status == .limited {
          Engine.shared.accessGranted()
        }
        promise.resolve(Library.accessString(status))
      }
    }

    AsyncFunction("getLibrarySummary") { (promise: Promise) in
      guard Library.canRead else {
        promise.reject("ERR_NO_ACCESS", "Bin Bunny has no access to photos.")
        return
      }
      DispatchQueue.global(qos: .userInitiated).async {
        promise.resolve(Engine.shared.library.summary())
      }
    }

    AsyncFunction("listAssets") { (offset: Int, limit: Int, promise: Promise) in
      guard Library.canRead else {
        promise.reject("ERR_NO_ACCESS", "Bin Bunny has no access to photos.")
        return
      }
      DispatchQueue.global(qos: .userInitiated).async {
        var lookup: (([String]) -> [String: Int64])?
        if let store = Engine.shared.store {
          lookup = { ids in store.bytes(for: ids) }
        }
        let assets = Engine.shared.library.list(
          offset: offset,
          limit: min(max(limit, 0), 1000),
          knownBytes: lookup
        )
        promise.resolve(assets)
      }
    }

    Function("startScan") {
      Engine.shared.startScan()
    }

    Function("pauseScan") {
      Engine.shared.pauseScan()
    }

    Function("getScanState") { () -> [String: Any] in
      Engine.shared.scanState()
    }

    AsyncFunction("getPacks") { (promise: Promise) in
      DispatchQueue.global(qos: .userInitiated).async {
        promise.resolve(Engine.shared.packs())
      }
    }

    AsyncFunction("getPackAssets") { (packId: String, offset: Int, limit: Int, promise: Promise) in
      DispatchQueue.global(qos: .userInitiated).async {
        promise.resolve(Engine.shared.packAssets(packId: packId, offset: offset, limit: limit))
      }
    }

    AsyncFunction("setDecision") { (assetId: String, decision: String?, promise: Promise) in
      DispatchQueue.global(qos: .userInitiated).async {
        do {
          try Engine.shared.setDecision(assetId: assetId, decision: decision)
          promise.resolve()
        } catch {
          promise.reject("ERR_DECISION", "\(error)")
        }
      }
    }

    AsyncFunction("trashAssets") { (assetIds: [String], promise: Promise) in
      DispatchQueue.global(qos: .userInitiated).async {
        Engine.shared.trash(ids: assetIds) { result in
          promise.resolve(result)
        }
      }
    }

    AsyncFunction("getSearchCounts") { (queries: [SearchQuery], promise: Promise) in
      let plain = queries.prefix(100).map { WordQuery($0) }
      DispatchQueue.global(qos: .userInitiated).async {
        promise.resolve(Engine.shared.searchCounts(plain))
      }
    }

    AsyncFunction("getSearchAssets") { (query: SearchQuery, offset: Int, limit: Int, promise: Promise) in
      let plain = WordQuery(query)
      DispatchQueue.global(qos: .userInitiated).async {
        promise.resolve(Engine.shared.searchAssets(plain, offset: offset, limit: limit))
      }
    }

    AsyncFunction("getStats") { (promise: Promise) in
      DispatchQueue.global(qos: .userInitiated).async {
        promise.resolve(Engine.shared.stats())
      }
    }

    AsyncFunction("listFeedable") { (beforeId: String?, beforeCreatedAt: Double?, limit: Int, promise: Promise) in
      DispatchQueue.global(qos: .userInitiated).async {
        promise.resolve(Engine.shared.feedable(beforeId: beforeId, beforeCreatedAt: beforeCreatedAt, limit: limit))
      }
    }

    AsyncFunction("listKept") { (offset: Int, limit: Int, promise: Promise) in
      DispatchQueue.global(qos: .userInitiated).async {
        promise.resolve(Engine.shared.kept(offset: offset, limit: limit))
      }
    }

    AsyncFunction("getFetchBest") { (promise: Promise) in
      DispatchQueue.global(qos: .userInitiated).async {
        promise.resolve(Engine.shared.fetchBest())
      }
    }

    AsyncFunction("saveFetchScore") { (score: Int, promise: Promise) in
      DispatchQueue.global(qos: .userInitiated).async {
        promise.resolve(Engine.shared.saveFetchScore(max(0, score)))
      }
    }

    AsyncFunction("getProfilePhoto") { (promise: Promise) in
      DispatchQueue.global(qos: .userInitiated).async {
        promise.resolve(Engine.shared.profilePhoto())
      }
    }

    AsyncFunction("setProfilePhoto") { (assetId: String?, promise: Promise) in
      DispatchQueue.global(qos: .userInitiated).async {
        Engine.shared.setProfilePhoto(assetId)
        promise.resolve()
      }
    }

    AsyncFunction("getCardName") { (promise: Promise) in
      DispatchQueue.global(qos: .userInitiated).async {
        promise.resolve(Engine.shared.cardName())
      }
    }

    AsyncFunction("setCardName") { (name: String?, promise: Promise) in
      DispatchQueue.global(qos: .userInitiated).async {
        Engine.shared.setCardName(name)
        promise.resolve()
      }
    }

    AsyncFunction("getSupportedLabels") { (promise: Promise) in
      DispatchQueue.global(qos: .userInitiated).async {
        let labels = Labels.supported().sorted()
        bbLog(.info, "Classifier lists \(labels.count) labels on this iOS version.")
        promise.resolve(labels)
      }
    }
  }
}
