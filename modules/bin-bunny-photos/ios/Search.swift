import ExpoModulesCore
import Foundation

/// A word search sent from TypeScript. The word list, and the labels and flags behind each
/// word, live in `src/features/search/words.ts`, so tuning a word needs no new build.
/// Only the text flags below are fixed in Swift, because the scan has to look for them.
struct SearchQuery: Record {
  /// Classifier labels. A photo matches when one of them reaches `minConfidence`.
  @Field var labels: [String] = []
  @Field var minConfidence: Double = 0.35
  /// Flags saved by the scan: `TextFlags.phrases` ids and `TextFlags.signalFlags`.
  @Field var flags: [String] = []
  /// Photos taken on today's month and day in an earlier year, by the phone's own calendar.
  @Field var onThisDay: Bool = false
  /// Photos newer than this many days are left out.
  @Field var minAgeDays: Int = 0
}

/// A plain copy of `SearchQuery` that is safe to pass between threads.
struct WordQuery: Sendable {
  let labels: [String]
  let minConfidence: Double
  let flags: [String]
  let onThisDay: Bool
  let minAgeDays: Int

  static let maxTerms = 60

  init(_ query: SearchQuery) {
    labels = Array(query.labels.filter { !$0.isEmpty }.prefix(Self.maxTerms))
    minConfidence = min(max(query.minConfidence, 0), 1)
    flags = Array(query.flags.filter { !$0.isEmpty }.prefix(Self.maxTerms))
    onThisDay = query.onThisDay
    minAgeDays = max(0, query.minAgeDays)
  }
}

/// Count, size and newest photos for one word search.
struct SearchSummary {
  let count: Int
  let bytes: Int64
  let sampleIds: [String]
}

/// Fixed words looked for in recognised text, for word search. A photo gets the flag id when
/// one of the phrases appears as a whole word. Only the ids are stored, never the text.
/// Text is read only on screenshots, utility images and photos with text-like labels
/// (`Analyzer.textWorthyLabels`). Every change here needs a new build and a bump of
/// `IndexStore.scanVersion`.
enum TextFlags {
  static let phrases: [(id: String, phrases: [String])] = [
    ("shipping", ["shipping", "shipped", "ship to", "tracking number", "tracking no", "waybill"]),
    ("delivery", ["delivery", "delivered", "out for delivery", "rider", "courier", "parcel"]),
    ("comments", ["comments", "comment", "replies", "reply", "add a comment"]),
    ("cart", ["cart", "add to cart", "basket", "checkout", "check out"]),
    ("check", ["check", "cheque", "checklist", "check-in", "pay to the order of"]),
    ("shopping", ["shop", "shopping", "buy now", "order", "sold"]),
    ("label", ["ingredients", "nutrition facts", "net wt", "net weight", "best before", "made in"]),
    ("eats", ["eats", "uber eats", "grabfood", "foodpanda", "doordash", "delivery fee"]),
    ("calendar", ["calendar", "all-day", "agenda", "schedule"]),
    ("tiktok", ["tiktok"]),
    ("promo", ["promo", "promo code", "voucher", "coupon", "discount", "% off", "sale"]),
    ("music", ["spotify", "now playing", "playlist", "lyrics", "apple music", "live music"]),
    ("price", ["price", "srp", "sale price", "regular price"]),
    ("size", ["size", "sizes", "size chart", "size guide"]),
    ("business", ["business", "inc.", "corp", "llc", "ltd", "company"]),
    ("tickets", ["ticket", "tickets", "e-ticket", "admit one", "boarding pass"]),
    ("books", ["chapter", "isbn"]),
    ("store", ["store", "store hours", "branch"]),
    ("menu", ["menu"]),
    ("invoice", ["invoice", "bill to", "amount due", "due date", "statement of account"]),
    ("receipt", ["receipt", "official receipt", "thank you for shopping"]),
    ("game", ["game over", "level", "score", "high score", "victory", "defeat"]),
    ("specific", ["specific"]),
    ("reference", ["reference", "reference number", "ref no", "ref. no", "ref #", "ref:"]),
    ("code", ["code", "promo code", "otp", "verification code", "voucher code"]),
  ]

  /// The text flags found in these lines. The lines are not kept.
  static func match(lines: [String]) -> Set<String> {
    var found = Set<String>()
    for raw in lines {
      let line = raw.lowercased()
      for entry in phrases where !found.contains(entry.id) {
        if entry.phrases.contains(where: { Keywords.containsWord(line, $0) }) {
          found.insert(entry.id)
        }
      }
    }
    return found
  }

  /// Flags read from the other signals, so a word can use them too.
  static func signalFlags(_ s: Signals) -> Set<String> {
    var flags = Set<String>()
    if s.hasBarcode { flags.insert("barcode") }
    if s.priceLines >= 3 { flags.insert("price_list") }
    if s.kwCurrency >= 1 { flags.insert("amounts") }
    if s.kwReceipt >= 1 { flags.insert("receipt_totals") }
    if s.kwTicket >= 2 { flags.insert("ticket_words") }
    if s.kwShopping >= 2 { flags.insert("shopping_words") }
    return flags
  }
}
