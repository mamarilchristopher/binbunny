import CoreGraphics
import Foundation
import ImageIO
import Vision

/// Signals for one photo, computed on the phone and stored in the index.
/// Recognised text is read in memory, turned into counts and flags, and thrown away.
struct Signals {
  /// Top classifier labels with confidence, highest first.
  var labels: [(String, Float)] = []
  var isUtility = false
  /// Apple's overall aesthetics score, from -1 to 1. Nil if the request failed.
  var aesthetics: Float?
  var hasFace = false
  var hasBarcode = false
  /// Largest barcode's share of the image area, 0 to 1.
  var barcodeArea: Double = 0
  /// Mean brightness, 0 (black) to 1 (white).
  var luma: Double = 0.5
  var textRan = false
  var textLines = 0
  /// Share of text lines narrower than 60% of the image width.
  var shortLineRatio: Double = 0
  /// Share of text lines that start in the right part of the image, as chat bubbles from "me" do.
  var rightLineRatio: Double = 0
  /// Lines that end in a price.
  var priceLines = 0
  /// Distinct shopping keywords found (order, cart, checkout...).
  var kwShopping = 0
  /// Lines with total, subtotal or tax beside an amount.
  var kwReceipt = 0
  /// Distinct ticket keywords found (boarding, gate, seat, admit...).
  var kwTicket = 0
  /// Currency amounts found.
  var kwCurrency = 0
  /// Word-search flags found in the text (`TextFlags.phrases`). Ids only, never the text.
  var textFlags: Set<String> = []

  /// Every word-search flag for this photo: text flags plus flags read from the other signals.
  var searchFlags: Set<String> {
    textFlags.union(TextFlags.signalFlags(self))
  }

  func confidence(of label: String) -> Float {
    labels.first { $0.0 == label }?.1 ?? 0
  }

  func maxConfidence(of candidates: Set<String>) -> Float {
    labels.filter { candidates.contains($0.0) }.map(\.1).max() ?? 0
  }

  func labelsJSON() -> String {
    let array = labels.map { [$0.0, Double((($0.1) * 1000).rounded() / 1000)] as [Any] }
    guard let data = try? JSONSerialization.data(withJSONObject: array),
      let string = String(data: data, encoding: .utf8)
    else {
      return "[]"
    }
    return string
  }
}

/// Runs Apple Vision on a small thumbnail. Uses the iOS 18 Swift Vision API.
enum Analyzer {
  /// Labels that make a photo worth reading for text.
  static let textWorthyLabels: Set<String> = [
    "receipt", "document", "printed_page", "handwriting", "whiteboard", "ticket", "menu", "sign",
    "screenshot", "text", "poster", "paper",
  ]
  static let labelFloor: Float = 0.05
  static let maxLabels = 12

  private static var reportedFailures = Set<String>()
  private static let failureLock = NSLock()

  static func analyze(
    image: CGImage,
    orientation: CGImagePropertyOrientation,
    isScreenshot: Bool
  ) async -> Signals {
    var signals = Signals()
    signals.luma = meanLuma(image)

    do {
      let request = ClassifyImageRequest()
      let observations = try await request.perform(on: image, orientation: orientation)
      signals.labels = observations
        .filter { $0.confidence >= labelFloor }
        .sorted { $0.confidence > $1.confidence }
        .prefix(maxLabels)
        .map { ($0.identifier, $0.confidence) }
    } catch {
      reportOnce("classify", error)
    }

    do {
      let request = CalculateImageAestheticsScoresRequest()
      let observation = try await request.perform(on: image, orientation: orientation)
      signals.isUtility = observation.isUtility
      signals.aesthetics = observation.overallScore
    } catch {
      reportOnce("aesthetics", error)
    }

    do {
      let request = DetectFaceRectanglesRequest()
      let faces = try await request.perform(on: image, orientation: orientation)
      signals.hasFace = !faces.isEmpty
    } catch {
      // Without a face check the photo must not be suggested. Treat a failure as a face.
      signals.hasFace = true
      reportOnce("faces", error)
    }

    do {
      let request = DetectBarcodesRequest()
      let codes = try await request.perform(on: image, orientation: orientation)
      signals.hasBarcode = !codes.isEmpty
      signals.barcodeArea = codes
        .map { Double($0.boundingBox.width * $0.boundingBox.height) }
        .max() ?? 0
    } catch {
      reportOnce("barcodes", error)
    }

    let wantsText = isScreenshot
      || signals.isUtility
      || signals.maxConfidence(of: textWorthyLabels) >= 0.2
    if wantsText {
      await readText(image: image, orientation: orientation, into: &signals)
    }
    return signals
  }

  private static func readText(
    image: CGImage,
    orientation: CGImagePropertyOrientation,
    into signals: inout Signals
  ) async {
    do {
      var request = RecognizeTextRequest()
      request.recognitionLevel = .accurate
      request.usesLanguageCorrection = false
      let observations = try await request.perform(on: image, orientation: orientation)
      signals.textRan = true

      var lines: [String] = []
      var shortLines = 0
      var rightLines = 0
      for observation in observations {
        guard let candidate = observation.topCandidates(1).first else { continue }
        lines.append(candidate.string)
        let box = observation.boundingBox
        if box.width < 0.6 { shortLines += 1 }
        if box.origin.x > 0.3 { rightLines += 1 }
      }
      signals.textLines = lines.count
      if !lines.isEmpty {
        signals.shortLineRatio = Double(shortLines) / Double(lines.count)
        signals.rightLineRatio = Double(rightLines) / Double(lines.count)
      }
      let counts = Keywords.count(lines: lines)
      signals.priceLines = counts.priceLines
      signals.kwShopping = counts.shopping
      signals.kwReceipt = counts.receipt
      signals.kwTicket = counts.ticket
      signals.kwCurrency = counts.currency
      signals.textFlags = TextFlags.match(lines: lines)
      // `lines` goes out of scope here. No text is stored or logged.
    } catch {
      reportOnce("text", error)
    }
  }

  /// Mean brightness of the image, sampled at 16 x 16.
  static func meanLuma(_ image: CGImage) -> Double {
    let width = 16
    let height = 16
    var pixels = [UInt8](repeating: 0, count: width * height)
    let drawn: Bool = pixels.withUnsafeMutableBytes { buffer in
      guard let base = buffer.baseAddress,
        let context = CGContext(
          data: base,
          width: width,
          height: height,
          bitsPerComponent: 8,
          bytesPerRow: width,
          space: CGColorSpaceCreateDeviceGray(),
          bitmapInfo: CGImageAlphaInfo.none.rawValue
        )
      else {
        return false
      }
      context.interpolationQuality = .low
      context.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
      return true
    }
    guard drawn else { return 0.5 }
    let total = pixels.reduce(0) { $0 + Int($1) }
    return Double(total) / Double(width * height) / 255.0
  }

  /// Logs the first failure of each request type, by error type only.
  private static func reportOnce(_ request: String, _ error: Error) {
    failureLock.lock()
    let isNew = reportedFailures.insert(request).inserted
    failureLock.unlock()
    if isNew {
      bbLog(.warn, "Vision \(request) request failed: \(String(describing: type(of: error))) \((error as NSError).code)")
    }
  }
}

/// Keyword and pattern counts over recognised text. Only the counts leave this function.
enum Keywords {
  struct Counts {
    var shopping = 0
    var receipt = 0
    var ticket = 0
    var currency = 0
    var priceLines = 0
  }

  static let shoppingWords = [
    "order", "cart", "checkout", "shipped", "delivered", "tracking", "shipping", "out for delivery",
  ]
  static let receiptWords = ["total", "subtotal", "sub-total", "tax", "vat", "gst", "amount due", "balance due"]
  static let ticketWords = ["boarding", "gate", "seat", "admit", "flight", "terminal", "departure", "row"]

  // An amount with two decimals, optionally with a currency sign or code.
  private static let amount = try! NSRegularExpression(
    pattern: #"(?:[$€£¥₱₹]\s?\d[\d,]*(?:\.\d{2})?|\d[\d,]*[.,]\d{2}(?:\s?(?:usd|eur|gbp|php|cad|aud))?)"#,
    options: [.caseInsensitive]
  )
  // A line that ends with a price.
  private static let trailingPrice = try! NSRegularExpression(
    pattern: #"(?:[$€£¥₱₹]\s?)?\d{1,4}(?:[.,]\d{2})\s*$"#,
    options: []
  )

  static func count(lines: [String]) -> Counts {
    var counts = Counts()
    var shoppingFound = Set<String>()
    var ticketFound = Set<String>()
    for raw in lines {
      let line = raw.lowercased()
      let range = NSRange(line.startIndex..., in: line)
      let amounts = amount.numberOfMatches(in: line, options: [], range: range)
      counts.currency += amounts
      if trailingPrice.firstMatch(in: line, options: [], range: range) != nil {
        counts.priceLines += 1
      }
      for word in shoppingWords where containsWord(line, word) {
        shoppingFound.insert(word)
      }
      for word in ticketWords where containsWord(line, word) {
        ticketFound.insert(word)
      }
      if amounts > 0, receiptWords.contains(where: { containsWord(line, $0) }) {
        counts.receipt += 1
      }
    }
    counts.shopping = shoppingFound.count
    counts.ticket = ticketFound.count
    return counts
  }

  /// Whole-word match, so "order" does not match "border".
  static func containsWord(_ line: String, _ word: String) -> Bool {
    var searchRange = line.startIndex..<line.endIndex
    while let found = line.range(of: word, options: [], range: searchRange) {
      let beforeOK = found.lowerBound == line.startIndex
        || !line[line.index(before: found.lowerBound)].isLetter
      let afterOK = found.upperBound == line.endIndex || !line[found.upperBound].isLetter
      if beforeOK && afterOK { return true }
      searchRange = found.upperBound..<line.endIndex
    }
    return false
  }
}

/// The classifier's label list on this iOS version.
enum Labels {
  static func supported() -> Set<String> {
    Set(ClassifyImageRequest().supportedIdentifiers)
  }
}
