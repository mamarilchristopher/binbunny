import Foundation
import Photos
import UIKit

/// One shared engine per app process. It outlives JavaScript reloads, so a scan keeps going
/// when the dev server reloads the app.
final class Engine: @unchecked Sendable {
  static let shared = Engine()

  let library = Library()
  private(set) var store: IndexStore?

  private let lock = NSLock()
  private var emitter: ((String, [String: Any?]) -> Void)?
  private var emitterOwner: ObjectIdentifier?

  private var scanTask: Task<Void, Never>?
  private var syncTask: Task<Void, Never>?
  private var scanned = 0
  private var total = 0
  private var pausedForDevice = false
  private var pausedForBackground = false
  private var resyncRequested = false
  /// Set when a start was asked for while a cancelled scan was still winding down.
  private var restartAfterFinish = false
  private var trashing = false
  private var lastProgressEmit = Date.distantPast
  private var lastPacksEmit = Date.distantPast
  private var changeWorkItem: DispatchWorkItem?

  private init() {
    do {
      let store = try IndexStore()
      try store.installPackDefs(PackRules.defs)
      self.store = store
      let counts = store.scanCounts()
      scanned = counts.scanned
      total = counts.total
    } catch {
      bbLog(.error, "Index unavailable: \(error)")
    }
    library.onChange = { [weak self] in self?.libraryChanged() }
    library.startObservingIfAllowed()
    observeDevice()
  }

  // MARK: - Events

  func attach(owner: AnyObject, emit: @escaping (String, [String: Any?]) -> Void) {
    lock.lock()
    emitter = emit
    emitterOwner = ObjectIdentifier(owner)
    lock.unlock()
    EngineLog.shared.setSink { [weak self] level, message in
      self?.emit("onLog", ["level": level.rawValue, "message": message])
    }
    DispatchQueue.global(qos: .utility).async { [weak self] in self?.logEnvironment() }
  }

  func detach(owner: AnyObject) {
    lock.lock()
    let isCurrent = emitterOwner == ObjectIdentifier(owner)
    if isCurrent {
      emitter = nil
      emitterOwner = nil
    }
    lock.unlock()
    if isCurrent {
      EngineLog.shared.setSink(nil)
    }
  }

  private func emit(_ name: String, _ body: [String: Any?]) {
    lock.lock()
    let currentEmitter = emitter
    lock.unlock()
    currentEmitter?(name, body)
  }

  private func logEnvironment() {
    let missing = PackRules.allRuleLabels.subtracting(Labels.supported())
    let os = ProcessInfo.processInfo.operatingSystemVersion
    let version = "\(os.majorVersion).\(os.minorVersion).\(os.patchVersion)"
    bbLog(.info, "Engine ready on iOS \(version). Index: \(store == nil ? "unavailable" : "open").")
    if !missing.isEmpty {
      bbLog(.warn, "Rule labels this iOS version does not list: \(missing.sorted().joined(separator: ", "))")
    }
  }

  // MARK: - Access

  func accessGranted() {
    library.startObservingIfAllowed()
  }

  // MARK: - Scan state

  func scanState() -> [String: Any] {
    lock.lock()
    defer { lock.unlock() }
    return ["scanned": scanned, "total": total, "running": scanTask != nil]
  }

  private func updateCounts(_ store: IndexStore) {
    let counts = store.scanCounts()
    lock.lock()
    scanned = counts.scanned
    total = counts.total
    lock.unlock()
  }

  private func emitProgress(force: Bool) {
    lock.lock()
    let now = Date()
    let due = force || now.timeIntervalSince(lastProgressEmit) >= 0.5
    if due { lastProgressEmit = now }
    let body: [String: Any?] = ["scanned": scanned, "total": total]
    lock.unlock()
    if due { emit("onScanProgress", body) }
  }

  private func emitPacksChanged(force: Bool) {
    lock.lock()
    let now = Date()
    let due = force || now.timeIntervalSince(lastPacksEmit) >= 3
    if due { lastPacksEmit = now }
    lock.unlock()
    if due { emit("onPacksChanged", [:]) }
  }

  // MARK: - Scan control

  func startScan() {
    lock.lock()
    guard scanTask == nil else {
      if scanTask?.isCancelled == true {
        // A paused scan is still winding down. Start again as soon as it stops.
        restartAfterFinish = true
      }
      lock.unlock()
      return
    }
    guard let store, Library.canRead else {
      lock.unlock()
      bbLog(.warn, "Scan not started: \(store == nil ? "the index is unavailable" : "no photo access").")
      return
    }
    pausedForDevice = false
    pausedForBackground = false
    scanTask = Task.detached(priority: .utility) { [weak self] in
      await self?.runScan(store: store)
      self?.scanFinished(store: store)
    }
    lock.unlock()
    bbLog(.info, "Scan started.")
    emitProgress(force: true)
  }

  func pauseScan() {
    lock.lock()
    let task = scanTask
    lock.unlock()
    task?.cancel()
    if task != nil {
      bbLog(.info, "Scan pause requested.")
    }
  }

  private func scanFinished(store: IndexStore) {
    lock.lock()
    scanTask = nil
    let restart = restartAfterFinish
    restartAfterFinish = false
    lock.unlock()
    updateCounts(store)
    let state = scanState()
    if let done = state["scanned"] as? Int, let all = state["total"] as? Int, all > 0, done >= all {
      store.setMetaValue("firstScanDone", "1")
    }
    emitProgress(force: true)
    emitPacksChanged(force: true)
    if restart {
      startScan()
    }
  }

  private func takeResyncRequest() -> Bool {
    lock.lock()
    defer { lock.unlock() }
    let requested = resyncRequested
    resyncRequested = false
    return requested
  }

  private func runScan(store: IndexStore) async {
    repeat {
      guard metadataPass(store: store) else { return }
      updateCounts(store)
      emitProgress(force: true)
      emitPacksChanged(force: true)

      fillScreenshotBytes(store: store)
      emitPacksChanged(force: true)

      await visionPass(store: store)
    } while !Task.isCancelled && takeResyncRequest()
  }

  /// Reads metadata for every image, refreshes the safety-rail flags and prunes deleted photos.
  /// Returns false if it was cancelled before finishing.
  @discardableResult
  private func metadataPass(store: IndexStore) -> Bool {
    let started = Date()
    let generation = Int64(started.timeIntervalSince1970 * 1000)
    let albumIds = Library.albumAssetIds()
    let result = PHAsset.fetchAssets(with: Library.imageFetchOptions())
    var batch: [AssetMeta] = []
    batch.reserveCapacity(500)
    var cancelled = false
    var failure: Error?
    var userEdited = 0
    var anyAdjustments = 0

    result.enumerateObjects { asset, _, stop in
      if Task.isCancelled {
        cancelled = true
        stop.pointee = true
        return
      }
      let meta = Library.meta(of: asset, albumIds: albumIds)
      if meta.isEdited { userEdited += 1 }
      if asset.hasAdjustments { anyAdjustments += 1 }
      batch.append(meta)
      if batch.count >= 500 {
        do {
          try store.upsertMeta(batch, generation: generation)
        } catch {
          failure = error
          stop.pointee = true
        }
        batch.removeAll(keepingCapacity: true)
      }
    }
    if let failure {
      bbLog(.error, "Metadata pass failed: \(failure)")
      return false
    }
    if cancelled {
      bbLog(.info, "Metadata pass stopped early.")
      return false
    }
    do {
      if !batch.isEmpty {
        try store.upsertMeta(batch, generation: generation)
      }
      let removed = try store.pruneUnseen(generation: generation)
      // The library size the first time Bin Bunny saw all of it, for "50,000 down to 20,000".
      if store.metaValue("firstPhotos") == nil && Library.currentStatus == .authorized {
        store.setMetaValue("firstPhotos", String(result.count))
        store.setMetaValue("firstPhotosAt", String(started.timeIntervalSince1970))
      }
      let ms = Int(Date().timeIntervalSince(started) * 1000)
      bbLog(
        .info,
        "Metadata pass: \(result.count) photos, \(albumIds.count) in albums, \(userEdited) user-edited, "
          + "\(anyAdjustments) with any adjustments, \(removed) removed, \(ms) ms."
      )
      return true
    } catch {
      bbLog(.error, "Metadata pass failed: \(error)")
      return false
    }
  }

  private func fillScreenshotBytes(store: IndexStore) {
    let started = Date()
    var filled = 0
    while !Task.isCancelled {
      let ids = store.screenshotsMissingBytes(limit: 200)
      if ids.isEmpty { break }
      let assets = PHAsset.fetchAssets(withLocalIdentifiers: ids, options: nil)
      var sizes: [(String, Int64)] = []
      var found = Set<String>()
      assets.enumerateObjects { asset, _, _ in
        sizes.append((asset.localIdentifier, Library.fileSize(of: asset)))
        found.insert(asset.localIdentifier)
      }
      for id in ids where !found.contains(id) {
        sizes.append((id, 0))
      }
      do {
        try store.setBytes(sizes)
      } catch {
        bbLog(.error, "Saving screenshot sizes failed: \(error)")
        break
      }
      filled += sizes.count
    }
    if filled > 0 {
      bbLog(.info, "Screenshot sizes: \(filled) in \(Int(Date().timeIntervalSince(started) * 1000)) ms.")
    }
  }

  private func visionPass(store: IndexStore) async {
    let started = Date()
    var processed = 0
    var unavailable = 0
    var firstHitLogged = false

    // A failed save would leave the asset unscanned and loop forever, so stop the pass instead.
    func save(_ id: String, _ bytes: Int64?, _ signals: Signals?, _ hits: [(String, Double)]) -> Bool {
      do {
        try store.saveScan(assetId: id, bytes: bytes, signals: signals, hits: hits)
        return true
      } catch {
        bbLog(.error, "Saving scan results failed: \(error). Scan stopped.")
        return false
      }
    }

    while !Task.isCancelled {
      if let reason = DeviceConditions.pauseReason() {
        lock.lock()
        pausedForDevice = true
        lock.unlock()
        bbLog(.info, "Scan paused: \(reason).")
        return
      }
      let ids = store.nextUnscanned(limit: 24)
      if ids.isEmpty { break }
      let fetched = PHAsset.fetchAssets(withLocalIdentifiers: ids, options: nil)
      var byId: [String: PHAsset] = [:]
      fetched.enumerateObjects { asset, _, _ in
        byId[asset.localIdentifier] = asset
      }

      for id in ids {
        if Task.isCancelled { break }
        guard let asset = byId[id] else {
          // Gone from the library. Mark it so the loop moves on; the next metadata pass prunes it.
          guard save(id, 0, nil, []) else { return }
          continue
        }
        let isScreenshot = asset.mediaSubtypes.contains(.photoScreenshot)
        let bytes = Library.fileSize(of: asset)
        guard let thumbnail = await Library.thumbnail(for: asset) else {
          // Not on the phone (iCloud only). No download: skip it.
          unavailable += 1
          guard save(id, bytes, nil, []) else { return }
          continue
        }
        let (image, orientation) = thumbnail
        let signals = await Analyzer.analyze(image: image, orientation: orientation, isScreenshot: isScreenshot)
        let hits = PackRules.hits(signals: signals, isScreenshot: isScreenshot)
        guard save(id, bytes, signals, hits) else { return }
        processed += 1
        if !firstHitLogged && !hits.isEmpty && !(signals.hasFace && !isScreenshot) {
          firstHitLogged = true
          bbLog(.info, "First recognised pack photo after \(String(format: "%.1f", Date().timeIntervalSince(started))) s.")
        }
      }
      updateCounts(store)
      emitProgress(force: false)
      emitPacksChanged(force: false)
    }

    let seconds = Date().timeIntervalSince(started)
    if processed > 0 || unavailable > 0 {
      let rate = seconds > 0 ? Double(processed) / seconds : 0
      bbLog(
        .info,
        "Recognition pass: \(processed) photos in \(String(format: "%.1f", seconds)) s "
          + "(\(String(format: "%.1f", rate)) per second), \(unavailable) not on the phone."
      )
    }
  }

  // MARK: - Library changes and device state

  private func libraryChanged() {
    lock.lock()
    changeWorkItem?.cancel()
    let item = DispatchWorkItem { [weak self] in self?.handleLibraryChange() }
    changeWorkItem = item
    lock.unlock()
    DispatchQueue.global(qos: .utility).asyncAfter(deadline: .now() + 2, execute: item)
  }

  private func handleLibraryChange() {
    guard let store else { return }
    lock.lock()
    if scanTask != nil {
      resyncRequested = true
      lock.unlock()
      return
    }
    let firstScanDone = store.metaValue("firstScanDone") == "1"
    let alreadySyncing = syncTask != nil
    lock.unlock()

    if firstScanDone {
      // After the first full scan, new or changed photos are scanned as they arrive.
      startScan()
    } else if !alreadySyncing {
      // Before that, only refresh metadata so deleted photos leave the packs.
      lock.lock()
      syncTask = Task.detached(priority: .utility) { [weak self] in
        guard let self else { return }
        self.metadataPass(store: store)
        self.updateCounts(store)
        self.emitProgress(force: true)
        self.emitPacksChanged(force: true)
        self.lock.lock()
        self.syncTask = nil
        self.lock.unlock()
      }
      lock.unlock()
    }
  }

  private func observeDevice() {
    let center = NotificationCenter.default
    center.addObserver(forName: .NSProcessInfoPowerStateDidChange, object: nil, queue: nil) { [weak self] _ in
      self?.deviceConditionsChanged()
    }
    center.addObserver(forName: ProcessInfo.thermalStateDidChangeNotification, object: nil, queue: nil) { [weak self] _ in
      self?.deviceConditionsChanged()
    }
    center.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: nil) { [weak self] _ in
      guard let self else { return }
      self.lock.lock()
      let task = self.scanTask
      if task != nil { self.pausedForBackground = true }
      self.lock.unlock()
      task?.cancel()
    }
    center.addObserver(forName: UIApplication.willEnterForegroundNotification, object: nil, queue: nil) { [weak self] _ in
      guard let self else { return }
      self.lock.lock()
      let resume = self.pausedForBackground
      self.lock.unlock()
      if resume {
        self.startScan()
      }
    }
  }

  private func deviceConditionsChanged() {
    lock.lock()
    let wasPaused = pausedForDevice
    lock.unlock()
    if wasPaused && DeviceConditions.pauseReason() == nil {
      bbLog(.info, "Device conditions back to normal. Resuming the scan.")
      startScan()
    }
  }

  // MARK: - Packs

  func packs() -> [[String: Any]] {
    guard let store else { return [] }
    return store.packSummaries(now: Date().timeIntervalSince1970, sampleCount: 4).map { pack in
      ["id": pack.id, "count": pack.count, "bytes": pack.bytes, "sampleIds": pack.sampleIds]
    }
  }

  func packAssets(packId: String, offset: Int, limit: Int) -> [[String: Any]] {
    guard let store else { return [] }
    return store.packAssets(
      packId: packId,
      now: Date().timeIntervalSince1970,
      offset: max(0, offset),
      limit: max(0, min(limit, 1000))
    ).map { asset in
      Library.assetDictionary(
        id: asset.id,
        createdAt: asset.createdAt,
        width: asset.width,
        height: asset.height,
        bytes: asset.bytes
      )
    }
  }

  // MARK: - Stats

  /// Numbers for sharing: the library at first full scan, now, everything cleared, and how
  /// many snacks were eaten. Counts only. Nil values go to JavaScript as null.
  func stats() -> [String: Any] {
    let photosNow = Library.canRead ? library.recentImages().count : 0
    guard let store else {
      return [
        "firstPhotos": NSNull(), "firstCountedAt": NSNull(), "photosNow": photosNow,
        "clearedCount": 0, "clearedBytes": 0, "snacksEaten": 0,
      ]
    }
    let first = store.metaValue("firstPhotos").flatMap { Int($0) }
    let firstAt = store.metaValue("firstPhotosAt").flatMap { Double($0) }
    let totals = store.clearTotals()
    return [
      "firstPhotos": first.map { $0 as Any } ?? NSNull(),
      "firstCountedAt": firstAt.map { ($0 * 1000) as Any } ?? NSNull(),
      "photosNow": photosNow,
      "clearedCount": totals.count,
      "clearedBytes": totals.bytes,
      "snacksEaten": store.snackClearCount(),
    ]
  }

  // MARK: - Profile picture (haul card)

  /// The photo the person picked for their haul card, while it is still in the library.
  /// Only its id is kept, in the meta table on the phone; the picture itself is never copied.
  func profilePhoto() -> String? {
    guard let store, Library.canRead, let id = store.metaValue("profilePhotoId") else { return nil }
    let found = PHAsset.fetchAssets(withLocalIdentifiers: [id], options: nil)
    return found.count > 0 ? id : nil
  }

  /// Saves the haul card's picture, or forgets it when nil or empty.
  func setProfilePhoto(_ id: String?) {
    guard let store else { return }
    if let id, !id.isEmpty {
      store.setMetaValue("profilePhotoId", id)
    } else {
      store.removeMetaValue("profilePhotoId")
    }
  }

  // MARK: - Name on the haul card

  /// Longest name kept, matching CARD_NAME_MAX in the app.
  static let cardNameMax = 24

  /// The name the person typed for their haul card, kept in the meta table on the phone.
  func cardName() -> String? {
    guard let store, let name = store.metaValue("cardName"), !name.isEmpty else { return nil }
    return name
  }

  /// Saves the haul card's name, trimmed and cut to `cardNameMax` characters,
  /// or forgets it when nil or blank.
  func setCardName(_ name: String?) {
    guard let store else { return }
    let trimmed = (name ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
    if trimmed.isEmpty {
      store.removeMetaValue("cardName")
    } else {
      store.setMetaValue("cardName", String(trimmed.prefix(Engine.cardNameMax)))
    }
  }

  // MARK: - Word search

  /// Today's month and day, and this year, from the phone's own calendar and time zone.
  /// SQLite's 'localtime' reads the same time zone.
  private func today() -> (monthDay: String, year: String) {
    let parts = Calendar.current.dateComponents([.year, .month, .day], from: Date())
    return (
      String(format: "%02d-%02d", parts.month ?? 1, parts.day ?? 1),
      String(format: "%04d", parts.year ?? 1970)
    )
  }

  func searchCounts(_ queries: [WordQuery]) -> [[String: Any]] {
    guard let store else { return queries.map { _ in ["count": 0, "bytes": 0, "sampleIds": [String]()] } }
    return store.searchSummaries(
      queries,
      now: Date().timeIntervalSince1970,
      today: today(),
      sampleCount: 4
    ).map { summary in
      ["count": summary.count, "bytes": summary.bytes, "sampleIds": summary.sampleIds]
    }
  }

  func searchAssets(_ query: WordQuery, offset: Int, limit: Int) -> [[String: Any]] {
    guard let store else { return [] }
    return store.searchAssets(
      query,
      now: Date().timeIntervalSince1970,
      today: today(),
      offset: max(0, offset),
      limit: max(0, min(limit, 1000))
    ).map { asset in
      Library.assetDictionary(
        id: asset.id,
        createdAt: asset.createdAt,
        width: asset.width,
        height: asset.height,
        bytes: asset.bytes
      )
    }
  }

  // MARK: - Fetch and the stash

  /// Fetch never shows photos from the last 7 days, like word search. A safety rail: fixed here.
  static let fetchMinAgeDays = 7

  /// Photos fetch may show next, newest first, after the photo `beforeId` (with its creation
  /// time in milliseconds, used when that photo has left the index, for example once fed).
  func feedable(beforeId: String?, beforeCreatedAt: Double?, limit: Int) -> [[String: Any]] {
    guard let store else { return [] }
    var before: (createdAt: Double, id: String)?
    if let beforeId {
      // The stored time is exact; a time that went through JavaScript may be off in the last digit.
      if let stored = store.createdAt(of: beforeId) {
        before = (stored, beforeId)
      } else if let beforeCreatedAt {
        before = (beforeCreatedAt / 1000, beforeId)
      }
    }
    return store.feedableAssets(
      now: Date().timeIntervalSince1970,
      minAgeDays: Self.fetchMinAgeDays,
      before: before,
      limit: max(0, min(limit, 1000))
    ).map(Self.dictionary)
  }

  /// The stash: kept photos, most recently kept first, and the total.
  func kept(offset: Int, limit: Int) -> [String: Any] {
    guard let store else { return ["total": 0, "assets": [[String: Any]]()] }
    let result = store.keptAssets(offset: max(0, offset), limit: max(0, min(limit, 1000)))
    return ["total": result.total, "assets": result.assets.map(Self.dictionary)]
  }

  /// The best fetch score so far: the most photos fed in one fetch session.
  func fetchBest() -> Int {
    store?.metaValue("fetchBest").flatMap { Int($0) } ?? 0
  }

  /// Saves a finished session's score and says whether it beat the best.
  func saveFetchScore(_ score: Int) -> [String: Any] {
    let previous = fetchBest()
    let isNewBest = score > previous
    if isNewBest {
      store?.setMetaValue("fetchBest", String(score))
    }
    return ["best": max(previous, score), "isNewBest": isNewBest]
  }

  private static func dictionary(_ asset: IndexedAsset) -> [String: Any] {
    Library.assetDictionary(
      id: asset.id,
      createdAt: asset.createdAt,
      width: asset.width,
      height: asset.height,
      bytes: asset.bytes
    )
  }

  func setDecision(assetId: String, decision: String?) throws {
    guard let store else { throw IndexError(description: "The index is unavailable") }
    if let decision, decision != "keep", decision != "never" {
      throw IndexError(description: "Unknown decision \(decision)")
    }
    try store.setDecision(assetId: assetId, decision: decision, now: Date().timeIntervalSince1970)
  }

  // MARK: - Trash

  /// The only code in the app that deletes. It re-checks every safety rail on the phone,
  /// asks PhotoKit to delete in one change request (iOS shows its own confirmation), and
  /// photos go to Recently Deleted.
  func trash(ids: [String], completion: @escaping ([String: Any]) -> Void) {
    guard let store, Library.canRead else {
      bbLog(.error, "Trash refused: no index or no photo access.")
      completion(["status": "failed", "count": 0])
      return
    }
    lock.lock()
    if trashing {
      lock.unlock()
      bbLog(.warn, "Trash refused: a delete is already waiting for iOS.")
      completion(["status": "failed", "count": 0])
      return
    }
    trashing = true
    lock.unlock()

    let unique = Array(Set(ids))
    let albumIds = Library.albumAssetIds()
    let decided = store.decidedAssets(in: unique)
    let faces = store.faceAssets(in: unique)
    let unscanned = store.unscannedNonScreenshots(in: unique)
    let fetched = PHAsset.fetchAssets(withLocalIdentifiers: unique, options: nil)

    var allowed: [PHAsset] = []
    var heldBack = 0
    fetched.enumerateObjects { asset, _, _ in
      let id = asset.localIdentifier
      let isScreenshot = asset.mediaSubtypes.contains(.photoScreenshot)
      let blocked = asset.mediaType != .image
        || asset.sourceType != .typeUserLibrary
        || asset.isFavorite
        || albumIds.contains(id)
        || Library.isEdited(asset)
        || asset.mediaSubtypes.contains(.photoLive)
        || asset.representsBurst
        || asset.burstIdentifier != nil
        || decided.contains(id)
        || faces.contains(id)
        || (!isScreenshot && unscanned.contains(id))
      if blocked {
        heldBack += 1
      } else {
        allowed.append(asset)
      }
    }
    let missing = unique.count - fetched.count
    if heldBack > 0 || missing > 0 {
      bbLog(.info, "Trash: \(heldBack) held back by safety rails, \(missing) no longer in the library.")
    }
    guard !allowed.isEmpty else {
      finishTrash()
      completion(["status": "failed", "count": 0])
      return
    }

    let allowedIds = allowed.map(\.localIdentifier)
    let packOf = store.primaryPacks(for: allowedIds)
    let bytesOf = store.bytes(for: allowedIds)
    let gate = OnceGate()

    DispatchQueue.global(qos: .userInitiated).asyncAfter(deadline: .now() + 20) { [weak self] in
      guard gate.claim() else { return }
      self?.finishTrash()
      bbLog(.warn, "Trash: iOS gave no answer within 20 seconds.")
      completion(["status": "timeout", "count": 0])
    }

    bbLog(.info, "Trash: asking iOS to delete \(allowed.count) photos.")
    PHPhotoLibrary.shared().performChanges({
      PHAssetChangeRequest.deleteAssets(allowed as NSArray)
    }) { [weak self] success, error in
      let status: String
      if success {
        status = "deleted"
        do {
          try store.recordClear(
            deletedIds: allowedIds,
            packOf: packOf,
            bytesOf: bytesOf,
            now: Date().timeIntervalSince1970
          )
        } catch {
          bbLog(.error, "Recording the clear failed: \(error)")
        }
        self?.emitPacksChanged(force: true)
      } else if Self.isUserCancelled(error) {
        status = "cancelled"
      } else {
        status = "failed"
        let nsError = error.map { $0 as NSError }
        bbLog(.error, "Trash failed: \(nsError?.domain ?? "unknown") \(nsError?.code ?? 0).")
      }
      bbLog(.info, "Trash: iOS answered \(status).")
      if gate.claim() {
        self?.finishTrash()
        completion(["status": status, "count": success ? allowed.count : 0])
      } else {
        bbLog(.warn, "Trash: the answer came after the timeout.")
      }
    }
  }

  private func finishTrash() {
    lock.lock()
    trashing = false
    lock.unlock()
  }

  static func isUserCancelled(_ error: Error?) -> Bool {
    guard let nsError = error.map({ $0 as NSError }) else { return false }
    return nsError.domain == PHPhotosErrorDomain && nsError.code == PHPhotosError.Code.userCancelled.rawValue
  }
}

/// Lets exactly one of two racing callbacks win.
final class OnceGate: @unchecked Sendable {
  private let lock = NSLock()
  private var claimed = false

  func claim() -> Bool {
    lock.lock()
    defer { lock.unlock() }
    if claimed { return false }
    claimed = true
    return true
  }
}

enum DeviceConditions {
  /// Why the scan should pause, or nil to keep going.
  static func pauseReason() -> String? {
    let info = ProcessInfo.processInfo
    if info.isLowPowerModeEnabled { return "Low Power Mode is on" }
    switch info.thermalState {
    case .serious, .critical: return "the phone is hot"
    default: return nil
    }
  }
}
