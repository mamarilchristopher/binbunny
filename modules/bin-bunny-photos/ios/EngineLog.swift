import Foundation

/// Log levels sent to JavaScript through the `onLog` event.
enum LogLevel: String {
  case debug
  case info
  case warn
  case error
}

/// Routes Swift log lines to the JavaScript debug screen and to the device console.
///
/// Rule: a log line may hold counts, timings, ids and error codes. It must never hold
/// recognised text, labels of a specific photo, or anything read from a photo's pixels.
final class EngineLog: @unchecked Sendable {
  static let shared = EngineLog()

  private let lock = NSLock()
  private var sink: ((LogLevel, String) -> Void)?

  func setSink(_ sink: ((LogLevel, String) -> Void)?) {
    lock.lock()
    self.sink = sink
    lock.unlock()
  }

  func log(_ level: LogLevel, _ message: String) {
    lock.lock()
    let currentSink = sink
    lock.unlock()
    NSLog("[BinBunny] %@ %@", level.rawValue, message)
    currentSink?(level, message)
  }
}

func bbLog(_ level: LogLevel, _ message: String) {
  EngineLog.shared.log(level, message)
}
