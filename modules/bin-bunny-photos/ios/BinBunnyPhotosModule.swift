import ExpoModulesCore
import Photos

/// The Bin Bunny photo module. Contract (frozen 2026-12-11; word search and getStats added the
/// same day with Chris's approval, decisions 53 and 64 in docs/DECISIONS.md):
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
///   getStats(): Promise<{ firstPhotos, firstCountedAt, photosNow, clearedCount, clearedBytes }>   added 2026-12-11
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

    AsyncFunction("getSupportedLabels") { (promise: Promise) in
      DispatchQueue.global(qos: .userInitiated).async {
        let labels = Labels.supported().sorted()
        bbLog(.info, "Classifier lists \(labels.count) labels on this iOS version.")
        promise.resolve(labels)
      }
    }
  }
}
