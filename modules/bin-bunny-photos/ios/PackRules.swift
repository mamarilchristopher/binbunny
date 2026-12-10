import Foundation

/// A pack: its id, its priority when a photo matches more than one pack (lower wins),
/// and the default age filter in days.
struct PackDef {
  let id: String
  let priority: Int
  let minAgeDays: Int
}

/// Starting rules for the v1 packs, from the build handoff. The spike tunes these thresholds
/// and drops any pack that cannot reach 95% precision. Every change here needs a new cloud build
/// and a bump of `IndexStore.scanVersion`.
enum PackRules {
  static let oldScreenshots = "old_screenshots"

  static let defs: [PackDef] = [
    PackDef(id: "shopping_screenshots", priority: 10, minAgeDays: 30),
    PackDef(id: "chat_screenshots", priority: 20, minAgeDays: 30),
    PackDef(id: "receipts", priority: 30, minAgeDays: 182),
    PackDef(id: "tickets", priority: 40, minAgeDays: 182),
    PackDef(id: "codes", priority: 50, minAgeDays: 30),
    PackDef(id: "menus", priority: 60, minAgeDays: 0),
    PackDef(id: "documents", priority: 70, minAgeDays: 182),
    PackDef(id: "signs", priority: 80, minAgeDays: 0),
    PackDef(id: "blurry", priority: 90, minAgeDays: 0),
    PackDef(id: oldScreenshots, priority: 100, minAgeDays: 30),
  ]

  // Label names come from the published list for an older classifier version.
  // `getSupportedLabels()` prints the real list on each iOS version; adjust these during M2.
  static let receiptLabels: Set<String> = ["receipt"]
  static let ticketLabels: Set<String> = ["ticket"]
  static let signLabels: Set<String> = ["sign", "street_sign"]
  static let documentLabels: Set<String> = ["document", "printed_page", "handwriting", "whiteboard"]

  /// Every label a rule depends on, so the app can log the ones this iOS version lacks.
  static var allRuleLabels: Set<String> {
    receiptLabels.union(ticketLabels).union(signLabels).union(documentLabels)
  }

  static let labelThreshold: Float = 0.35
  static let codeAreaThreshold = 0.12
  static let blurryScoreThreshold: Float = -0.6
  static let darkLumaThreshold = 0.06

  /// The packs a scanned photo matches, before safety rails and age filters,
  /// which the index applies when it reads packs.
  static func hits(signals s: Signals, isScreenshot: Bool) -> [(String, Double)] {
    var hits: [(String, Double)] = []

    if isScreenshot && s.kwShopping >= 2 {
      hits.append(("shopping_screenshots", Double(s.kwShopping)))
    }

    // Experimental: dense text in short rows, with bubbles on both sides.
    if isScreenshot && s.textLines >= 8 && s.shortLineRatio >= 0.6
      && s.rightLineRatio >= 0.15 && s.rightLineRatio <= 0.85
    {
      hits.append(("chat_screenshots", s.shortLineRatio))
    }

    let receiptConfidence = s.maxConfidence(of: receiptLabels)
    if receiptConfidence >= labelThreshold || (s.isUtility && s.kwReceipt >= 1) {
      hits.append(("receipts", Double(max(receiptConfidence, s.kwReceipt > 0 ? 0.5 : 0))))
    }

    let ticketConfidence = s.maxConfidence(of: ticketLabels)
    if ticketConfidence >= labelThreshold || s.kwTicket >= 2 {
      hits.append(("tickets", Double(max(ticketConfidence, s.kwTicket >= 2 ? 0.5 : 0))))
    }

    if s.hasBarcode && s.barcodeArea >= codeAreaThreshold && (s.isUtility || isScreenshot) {
      hits.append(("codes", s.barcodeArea))
    }

    // Experimental: several lines ending in a price, and no receipt totals.
    if s.priceLines >= 5 && s.kwReceipt == 0 {
      hits.append(("menus", Double(s.priceLines)))
    }

    let documentConfidence = s.maxConfidence(of: documentLabels)
    if documentConfidence >= labelThreshold && s.isUtility {
      hits.append(("documents", Double(documentConfidence)))
    }

    let signConfidence = s.maxConfidence(of: signLabels)
    if signConfidence >= labelThreshold && !isScreenshot {
      hits.append(("signs", Double(signConfidence)))
    }

    if !isScreenshot {
      let isBlurry = (s.aesthetics ?? 0) <= blurryScoreThreshold
      let isDark = s.luma <= darkLumaThreshold
      if isBlurry || isDark {
        hits.append(("blurry", Double(-(s.aesthetics ?? 0))))
      }
    }

    return hits
  }
}
