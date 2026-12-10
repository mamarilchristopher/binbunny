import Foundation
import Photos
import UIKit

/// Everything that reads the photo library through PhotoKit.
final class Library: NSObject, PHPhotoLibraryChangeObserver, @unchecked Sendable {
  private let lock = NSLock()
  private var cachedRecent: PHFetchResult<PHAsset>?
  private var observing = false

  /// Called (debounced by the engine) when the library changes.
  var onChange: (() -> Void)?

  // MARK: - Access

  static func accessString(_ status: PHAuthorizationStatus) -> String {
    switch status {
    case .notDetermined: return "notDetermined"
    case .restricted: return "restricted"
    case .denied: return "denied"
    case .authorized: return "full"
    case .limited: return "limited"
    @unknown default: return "denied"
    }
  }

  static var currentStatus: PHAuthorizationStatus {
    PHPhotoLibrary.authorizationStatus(for: .readWrite)
  }

  static var canRead: Bool {
    let status = currentStatus
    return status == .authorized || status == .limited
  }

  func startObservingIfAllowed() {
    lock.lock()
    defer { lock.unlock() }
    guard !observing, Self.canRead else { return }
    PHPhotoLibrary.shared().register(self)
    observing = true
  }

  func photoLibraryDidChange(_ changeInstance: PHChange) {
    lock.lock()
    cachedRecent = nil
    lock.unlock()
    onChange?()
  }

  // MARK: - Fetching

  /// Image assets in the user's own library, newest first. Shared-album and synced photos
  /// are left out: the app cannot delete them.
  static func imageFetchOptions() -> PHFetchOptions {
    let options = PHFetchOptions()
    options.predicate = NSPredicate(format: "mediaType == %d", PHAssetMediaType.image.rawValue)
    options.sortDescriptors = [NSSortDescriptor(key: "creationDate", ascending: false)]
    options.includeAssetSourceTypes = [.typeUserLibrary]
    return options
  }

  func recentImages() -> PHFetchResult<PHAsset> {
    lock.lock()
    defer { lock.unlock() }
    if let cachedRecent { return cachedRecent }
    let result = PHAsset.fetchAssets(with: Self.imageFetchOptions())
    cachedRecent = result
    return result
  }

  func summary() -> [String: Any] {
    let photos = recentImages().count
    let options = Self.imageFetchOptions()
    options.predicate = NSPredicate(
      format: "mediaType == %d AND (mediaSubtypes & %d) != 0",
      PHAssetMediaType.image.rawValue,
      PHAssetMediaSubtype.photoScreenshot.rawValue
    )
    options.sortDescriptors = nil
    let screenshots = PHAsset.fetchAssets(with: options).count
    return ["photos": photos, "screenshots": screenshots]
  }

  func list(offset: Int, limit: Int, knownBytes: (([String]) -> [String: Int64])?) -> [[String: Any]] {
    let result = recentImages()
    guard offset >= 0, limit > 0, offset < result.count else { return [] }
    let end = min(result.count, offset + limit)
    let assets = result.objects(at: IndexSet(integersIn: offset..<end))
    let known = knownBytes?(assets.map(\.localIdentifier)) ?? [:]
    return assets.map { asset in
      let bytes = known[asset.localIdentifier] ?? Self.fileSize(of: asset)
      return Self.assetDictionary(
        id: asset.localIdentifier,
        createdAt: Self.createdAt(of: asset),
        width: asset.pixelWidth,
        height: asset.pixelHeight,
        bytes: bytes
      )
    }
  }

  static func assetDictionary(id: String, createdAt: Double, width: Int, height: Int, bytes: Int64) -> [String: Any] {
    [
      "id": id,
      // Milliseconds since 1970, like a JavaScript Date.
      "createdAt": createdAt * 1000,
      "width": width,
      "height": height,
      "bytes": bytes,
    ]
  }

  // MARK: - Metadata

  static func createdAt(of asset: PHAsset) -> Double {
    // An unknown date counts as "now", so it never passes an age filter by accident.
    (asset.creationDate ?? asset.modificationDate ?? Date()).timeIntervalSince1970
  }

  static func meta(of asset: PHAsset, albumIds: Set<String>) -> AssetMeta {
    AssetMeta(
      id: asset.localIdentifier,
      createdAt: createdAt(of: asset),
      modifiedAt: (asset.modificationDate ?? asset.creationDate ?? Date.distantPast).timeIntervalSince1970,
      width: asset.pixelWidth,
      height: asset.pixelHeight,
      isScreenshot: asset.mediaSubtypes.contains(.photoScreenshot),
      isFavorite: asset.isFavorite,
      inAlbum: albumIds.contains(asset.localIdentifier),
      isEdited: isEdited(asset),
      isLive: asset.mediaSubtypes.contains(.photoLive),
      isBurst: asset.representsBurst || asset.burstIdentifier != nil
    )
  }

  /// Edited by the user. Camera-applied adjustments (such as Photographic Styles) do not count.
  static func isEdited(_ asset: PHAsset) -> Bool {
    asset.adjustmentsState == .userAdjusted
  }

  /// Ids of every image that sits in an album: albums the user made, shared albums and synced
  /// albums. Smart albums (Recents, Screenshots, Favourites) are not included.
  static func albumAssetIds() -> Set<String> {
    var ids = Set<String>()
    let albums = PHAssetCollection.fetchAssetCollections(with: .album, subtype: .any, options: nil)
    let options = PHFetchOptions()
    options.predicate = NSPredicate(format: "mediaType == %d", PHAssetMediaType.image.rawValue)
    albums.enumerateObjects { collection, _, _ in
      let assets = PHAsset.fetchAssets(in: collection, options: options)
      assets.enumerateObjects { asset, _, _ in
        ids.insert(asset.localIdentifier)
      }
    }
    return ids
  }

  /// Total bytes of an asset's stored resources.
  /// iOS 27 adds a public `dataSize`; until the build uses that SDK, this reads the
  /// `fileSize` key, guarded so a missing key returns 0 instead of crashing.
  static func fileSize(of asset: PHAsset) -> Int64 {
    let resources = PHAssetResource.assetResources(for: asset)
    var total: Int64 = 0
    let selector = NSSelectorFromString("fileSize")
    for resource in resources where resource.responds(to: selector) {
      if let number = resource.value(forKey: "fileSize") as? NSNumber {
        total += number.int64Value
      }
    }
    return total
  }

  // MARK: - Thumbnails for recognition

  /// A thumbnail about `longSide` pixels on its long side, from the phone only (no iCloud download).
  static func thumbnail(
    for asset: PHAsset,
    longSide: CGFloat = 384
  ) async -> (CGImage, CGImagePropertyOrientation)? {
    let options = PHImageRequestOptions()
    options.isNetworkAccessAllowed = false
    options.deliveryMode = .highQualityFormat
    options.resizeMode = .fast
    options.isSynchronous = false
    options.version = .current

    let width = CGFloat(max(asset.pixelWidth, 1))
    let height = CGFloat(max(asset.pixelHeight, 1))
    let scale = min(1, longSide / max(width, height))
    let target = CGSize(width: max(1, (width * scale).rounded()), height: max(1, (height * scale).rounded()))

    return await withCheckedContinuation {
      (continuation: CheckedContinuation<(CGImage, CGImagePropertyOrientation)?, Never>) in
      // With .highQualityFormat, Photos calls the handler exactly once.
      PHImageManager.default().requestImage(
        for: asset,
        targetSize: target,
        contentMode: .aspectFit,
        options: options
      ) { image, _ in
        guard let image, let cgImage = image.cgImage else {
          continuation.resume(returning: nil)
          return
        }
        continuation.resume(returning: (cgImage, CGImagePropertyOrientation(image.imageOrientation)))
      }
    }
  }
}

extension CGImagePropertyOrientation {
  init(_ orientation: UIImage.Orientation) {
    switch orientation {
    case .up: self = .up
    case .upMirrored: self = .upMirrored
    case .down: self = .down
    case .downMirrored: self = .downMirrored
    case .left: self = .left
    case .leftMirrored: self = .leftMirrored
    case .right: self = .right
    case .rightMirrored: self = .rightMirrored
    @unknown default: self = .up
    }
  }
}
