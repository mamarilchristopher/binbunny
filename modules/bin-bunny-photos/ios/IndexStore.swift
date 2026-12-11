import Foundation
import SQLite3

/// SQLite's "copy this string now" destructor, which the C macro SQLITE_TRANSIENT stands for.
private let sqliteTransient = unsafeBitCast(-1, to: sqlite3_destructor_type.self)

enum SQLValue {
  case int(Int64)
  case real(Double)
  case text(String)
  case null
}

struct IndexError: Error, CustomStringConvertible {
  let description: String
}

/// One row of a query result. Only valid inside the row closure.
struct SQLRow {
  fileprivate let stmt: OpaquePointer

  func int(_ column: Int32) -> Int64 { sqlite3_column_int64(stmt, column) }
  func double(_ column: Int32) -> Double { sqlite3_column_double(stmt, column) }
  func bool(_ column: Int32) -> Bool { sqlite3_column_int64(stmt, column) != 0 }
  func isNull(_ column: Int32) -> Bool { sqlite3_column_type(stmt, column) == SQLITE_NULL }
  func text(_ column: Int32) -> String {
    guard let cString = sqlite3_column_text(stmt, column) else { return "" }
    return String(cString: cString)
  }
}

/// Metadata read from PhotoKit for one image asset.
struct AssetMeta {
  let id: String
  let createdAt: Double
  let modifiedAt: Double
  let width: Int
  let height: Int
  let isScreenshot: Bool
  let isFavorite: Bool
  let inAlbum: Bool
  let isEdited: Bool
  let isLive: Bool
  let isBurst: Bool
}

/// A pack's totals after safety rails and its age filter.
struct PackSummary {
  let id: String
  let count: Int
  let bytes: Int64
  let sampleIds: [String]
}

/// One asset row returned to JavaScript.
struct IndexedAsset {
  let id: String
  let createdAt: Double
  let width: Int
  let height: Int
  let bytes: Int64
}

/// The on-device index: a SQLite file in Application Support, excluded from backups.
/// TypeScript never opens it. All access goes through one serial queue.
final class IndexStore: @unchecked Sendable {
  /// Bump when the signals or pack rules change, so every asset is scanned again.
  /// 2: word search (label_hits and flag_hits).
  static let scanVersion: Int64 = 2

  private var db: OpaquePointer?
  private let queue = DispatchQueue(label: "app.binbunny.index")

  init() throws {
    let fileManager = FileManager.default
    var directory = try fileManager.url(
      for: .applicationSupportDirectory,
      in: .userDomainMask,
      appropriateFor: nil,
      create: true
    ).appendingPathComponent("BinBunny", isDirectory: true)
    try fileManager.createDirectory(at: directory, withIntermediateDirectories: true)

    // The index holds signals derived from photos. Keep it out of iCloud and computer backups.
    var resourceValues = URLResourceValues()
    resourceValues.isExcludedFromBackup = true
    try? directory.setResourceValues(resourceValues)

    let path = directory.appendingPathComponent("index.sqlite").path
    let flags = SQLITE_OPEN_READWRITE | SQLITE_OPEN_CREATE | SQLITE_OPEN_FULLMUTEX
    guard sqlite3_open_v2(path, &db, flags, nil) == SQLITE_OK else {
      let message = db.map { String(cString: sqlite3_errmsg($0)) } ?? "unknown"
      throw IndexError(description: "Could not open the index: \(message)")
    }
    try queue.sync {
      try execRaw("PRAGMA journal_mode=WAL;")
      try execRaw("PRAGMA foreign_keys=OFF;")
      try migrate()
    }
  }

  deinit {
    sqlite3_close(db)
  }

  // MARK: - Schema

  private func migrate() throws {
    try execRaw("""
      CREATE TABLE IF NOT EXISTS meta (
        key TEXT PRIMARY KEY,
        value TEXT
      );
      CREATE TABLE IF NOT EXISTS assets (
        id TEXT PRIMARY KEY,
        created_at REAL NOT NULL,
        modified_at REAL NOT NULL,
        width INTEGER NOT NULL,
        height INTEGER NOT NULL,
        bytes INTEGER,
        scan_version INTEGER NOT NULL DEFAULT 0,
        is_screenshot INTEGER NOT NULL DEFAULT 0,
        is_favorite INTEGER NOT NULL DEFAULT 0,
        in_album INTEGER NOT NULL DEFAULT 0,
        is_edited INTEGER NOT NULL DEFAULT 0,
        is_live INTEGER NOT NULL DEFAULT 0,
        is_burst INTEGER NOT NULL DEFAULT 0,
        unavailable INTEGER NOT NULL DEFAULT 0,
        seen INTEGER NOT NULL DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS assets_created ON assets(created_at DESC);
      CREATE INDEX IF NOT EXISTS assets_scan ON assets(scan_version, created_at DESC);
      CREATE TABLE IF NOT EXISTS signals (
        asset_id TEXT PRIMARY KEY,
        labels TEXT,
        is_utility INTEGER NOT NULL DEFAULT 0,
        aesthetics REAL,
        has_face INTEGER NOT NULL DEFAULT 0,
        has_barcode INTEGER NOT NULL DEFAULT 0,
        barcode_area REAL NOT NULL DEFAULT 0,
        luma REAL,
        text_ran INTEGER NOT NULL DEFAULT 0,
        text_lines INTEGER NOT NULL DEFAULT 0,
        short_line_ratio REAL NOT NULL DEFAULT 0,
        right_line_ratio REAL NOT NULL DEFAULT 0,
        price_lines INTEGER NOT NULL DEFAULT 0,
        kw_shopping INTEGER NOT NULL DEFAULT 0,
        kw_receipt INTEGER NOT NULL DEFAULT 0,
        kw_ticket INTEGER NOT NULL DEFAULT 0,
        kw_currency INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS pack_hits (
        asset_id TEXT NOT NULL,
        pack_id TEXT NOT NULL,
        score REAL NOT NULL,
        PRIMARY KEY (asset_id, pack_id)
      );
      CREATE INDEX IF NOT EXISTS pack_hits_pack ON pack_hits(pack_id);
      CREATE TABLE IF NOT EXISTS label_hits (
        asset_id TEXT NOT NULL,
        label TEXT NOT NULL,
        confidence REAL NOT NULL,
        PRIMARY KEY (asset_id, label)
      );
      CREATE INDEX IF NOT EXISTS label_hits_label ON label_hits(label, confidence);
      CREATE TABLE IF NOT EXISTS flag_hits (
        asset_id TEXT NOT NULL,
        flag TEXT NOT NULL,
        PRIMARY KEY (asset_id, flag)
      );
      CREATE INDEX IF NOT EXISTS flag_hits_flag ON flag_hits(flag);
      CREATE TABLE IF NOT EXISTS pack_defs (
        id TEXT PRIMARY KEY,
        priority INTEGER NOT NULL,
        min_age_days INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS decisions (
        asset_id TEXT PRIMARY KEY,
        decision TEXT NOT NULL,
        decided_at REAL NOT NULL
      );
      CREATE TABLE IF NOT EXISTS clears (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        pack_id TEXT NOT NULL,
        count INTEGER NOT NULL,
        bytes INTEGER NOT NULL,
        cleared_at REAL NOT NULL
      );
      """)
  }

  /// Writes the pack definitions (priority and age filter) from the Swift rules on every launch.
  func installPackDefs(_ defs: [PackDef]) throws {
    try queue.sync {
      try inTransaction {
        try execRaw("DELETE FROM pack_defs;")
        for def in defs {
          try runRaw(
            "INSERT INTO pack_defs (id, priority, min_age_days) VALUES (?, ?, ?);",
            [.text(def.id), .int(Int64(def.priority)), .int(Int64(def.minAgeDays))]
          )
        }
      }
    }
  }

  // MARK: - Metadata pass

  /// Inserts or updates metadata for a batch of assets. A changed modification date
  /// sends the asset back to the scan queue. `generation` marks rows seen in this pass.
  func upsertMeta(_ metas: [AssetMeta], generation: Int64) throws {
    try queue.sync {
      try inTransaction {
        for meta in metas {
          try runRaw(
            """
            INSERT INTO assets (id, created_at, modified_at, width, height, is_screenshot,
              is_favorite, in_album, is_edited, is_live, is_burst, seen)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
              scan_version = CASE WHEN excluded.modified_at != assets.modified_at
                THEN 0 ELSE assets.scan_version END,
              unavailable = CASE WHEN excluded.modified_at != assets.modified_at
                THEN 0 ELSE assets.unavailable END,
              created_at = excluded.created_at,
              modified_at = excluded.modified_at,
              width = excluded.width,
              height = excluded.height,
              is_screenshot = excluded.is_screenshot,
              is_favorite = excluded.is_favorite,
              in_album = excluded.in_album,
              is_edited = excluded.is_edited,
              is_live = excluded.is_live,
              is_burst = excluded.is_burst,
              seen = excluded.seen;
            """,
            [
              .text(meta.id), .real(meta.createdAt), .real(meta.modifiedAt),
              .int(Int64(meta.width)), .int(Int64(meta.height)),
              .int(meta.isScreenshot ? 1 : 0), .int(meta.isFavorite ? 1 : 0),
              .int(meta.inAlbum ? 1 : 0), .int(meta.isEdited ? 1 : 0),
              .int(meta.isLive ? 1 : 0), .int(meta.isBurst ? 1 : 0),
              .int(generation),
            ]
          )
          if meta.isScreenshot {
            // The screenshot pack needs no recognition, so it appears straight from metadata.
            try runRaw(
              "INSERT OR IGNORE INTO pack_hits (asset_id, pack_id, score) VALUES (?, ?, 1.0);",
              [.text(meta.id), .text(PackRules.oldScreenshots)]
            )
          }
        }
      }
    }
  }

  /// Removes assets that were not seen in the latest metadata pass (deleted from the library).
  func pruneUnseen(generation: Int64) throws -> Int {
    try queue.sync {
      var removed = 0
      try inTransaction {
        let gone = "SELECT id FROM assets WHERE seen != ?"
        try runRaw("DELETE FROM signals WHERE asset_id IN (\(gone));", [.int(generation)])
        try runRaw("DELETE FROM pack_hits WHERE asset_id IN (\(gone));", [.int(generation)])
        try runRaw("DELETE FROM label_hits WHERE asset_id IN (\(gone));", [.int(generation)])
        try runRaw("DELETE FROM flag_hits WHERE asset_id IN (\(gone));", [.int(generation)])
        try runRaw("DELETE FROM assets WHERE seen != ?;", [.int(generation)])
        removed = Int(sqlite3_changes(db))
      }
      return removed
    }
  }

  /// Screenshots whose byte size is still unknown, newest first.
  func screenshotsMissingBytes(limit: Int) -> [String] {
    queue.sync {
      (try? queryRaw(
        "SELECT id FROM assets WHERE is_screenshot = 1 AND bytes IS NULL ORDER BY created_at DESC LIMIT ?;",
        [.int(Int64(limit))]
      ) { $0.text(0) }) ?? []
    }
  }

  func setBytes(_ sizes: [(String, Int64)]) throws {
    try queue.sync {
      try inTransaction {
        for (id, bytes) in sizes {
          try runRaw("UPDATE assets SET bytes = ? WHERE id = ?;", [.int(bytes), .text(id)])
        }
      }
    }
  }

  // MARK: - Scan

  /// The next assets to scan, newest first.
  func nextUnscanned(limit: Int) -> [String] {
    queue.sync {
      (try? queryRaw(
        """
        SELECT id FROM assets
        WHERE scan_version < ? AND is_live = 0 AND is_burst = 0
        ORDER BY created_at DESC LIMIT ?;
        """,
        [.int(Self.scanVersion), .int(Int64(limit))]
      ) { $0.text(0) }) ?? []
    }
  }

  /// Counts for the scan progress: scanned and total eligible assets.
  /// Live Photos and bursts are out of scope for v1 and are not scanned.
  func scanCounts() -> (scanned: Int, total: Int) {
    queue.sync {
      let rows = (try? queryRaw(
        """
        SELECT
          SUM(CASE WHEN scan_version >= ? THEN 1 ELSE 0 END),
          COUNT(*)
        FROM assets WHERE is_live = 0 AND is_burst = 0;
        """,
        [.int(Self.scanVersion)]
      ) { (Int($0.int(0)), Int($0.int(1))) }) ?? []
      return rows.first ?? (0, 0)
    }
  }

  /// Saves the result of scanning one asset, replacing its earlier signals and pack hits.
  func saveScan(assetId: String, bytes: Int64?, signals: Signals?, hits: [(String, Double)]) throws {
    try queue.sync {
      try inTransaction {
        try runRaw(
          """
          UPDATE assets SET scan_version = ?, bytes = COALESCE(?, bytes), unavailable = ?
          WHERE id = ?;
          """,
          [
            .int(Self.scanVersion),
            bytes.map { SQLValue.int($0) } ?? SQLValue.null,
            .int(signals == nil ? 1 : 0),
            .text(assetId),
          ]
        )
        try runRaw("DELETE FROM signals WHERE asset_id = ?;", [.text(assetId)])
        try runRaw("DELETE FROM label_hits WHERE asset_id = ?;", [.text(assetId)])
        try runRaw("DELETE FROM flag_hits WHERE asset_id = ?;", [.text(assetId)])
        try runRaw(
          "DELETE FROM pack_hits WHERE asset_id = ? AND pack_id != ?;",
          [.text(assetId), .text(PackRules.oldScreenshots)]
        )
        guard let s = signals else { return }
        try runRaw(
          """
          INSERT INTO signals (asset_id, labels, is_utility, aesthetics, has_face, has_barcode,
            barcode_area, luma, text_ran, text_lines, short_line_ratio, right_line_ratio,
            price_lines, kw_shopping, kw_receipt, kw_ticket, kw_currency)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
          """,
          [
            .text(assetId),
            .text(s.labelsJSON()),
            .int(s.isUtility ? 1 : 0),
            s.aesthetics.map { SQLValue.real(Double($0)) } ?? SQLValue.null,
            .int(s.hasFace ? 1 : 0),
            .int(s.hasBarcode ? 1 : 0),
            .real(s.barcodeArea),
            .real(s.luma),
            .int(s.textRan ? 1 : 0),
            .int(Int64(s.textLines)),
            .real(s.shortLineRatio),
            .real(s.rightLineRatio),
            .int(Int64(s.priceLines)),
            .int(Int64(s.kwShopping)),
            .int(Int64(s.kwReceipt)),
            .int(Int64(s.kwTicket)),
            .int(Int64(s.kwCurrency)),
          ]
        )
        for (packId, score) in hits {
          try runRaw(
            "INSERT OR REPLACE INTO pack_hits (asset_id, pack_id, score) VALUES (?, ?, ?);",
            [.text(assetId), .text(packId), .real(score)]
          )
        }
        // Word search reads these two tables. Labels are the classifier's own names.
        for (label, confidence) in s.labels {
          try runRaw(
            "INSERT OR REPLACE INTO label_hits (asset_id, label, confidence) VALUES (?, ?, ?);",
            [.text(assetId), .text(label), .real(Double(confidence))]
          )
        }
        for flag in s.searchFlags {
          try runRaw(
            "INSERT OR IGNORE INTO flag_hits (asset_id, flag) VALUES (?, ?);",
            [.text(assetId), .text(flag)]
          )
        }
      }
    }
  }

  // MARK: - Packs

  /// Each asset counts in one pack only: the matching pack with the lowest priority number.
  /// Safety rails and each pack's age filter are applied here, at read time, so a change to a
  /// favourite, album or decision takes effect without a new scan.
  private func eligibleSQL(extraWhere: String) -> String {
    """
    SELECT r.pack_id AS pack_id, a.id AS id, a.created_at AS created_at,
      a.width AS width, a.height AS height, COALESCE(a.bytes, 0) AS bytes
    FROM (
      SELECT h.asset_id, h.pack_id, d.min_age_days,
        ROW_NUMBER() OVER (PARTITION BY h.asset_id ORDER BY d.priority ASC) AS rn
      FROM pack_hits h JOIN pack_defs d ON d.id = h.pack_id
    ) r
    JOIN assets a ON a.id = r.asset_id
    LEFT JOIN signals s ON s.asset_id = a.id
    LEFT JOIN decisions k ON k.asset_id = a.id
    WHERE r.rn = 1
      AND a.is_favorite = 0
      AND a.in_album = 0
      AND a.is_edited = 0
      AND a.is_live = 0
      AND a.is_burst = 0
      AND k.asset_id IS NULL
      AND (a.is_screenshot = 1 OR COALESCE(s.has_face, 0) = 0)
      AND a.created_at <= (? - r.min_age_days * 86400.0)
      \(extraWhere)
    """
  }

  func packSummaries(now: Double, sampleCount: Int) -> [PackSummary] {
    queue.sync {
      let totals = (try? queryRaw(
        "SELECT pack_id, COUNT(*), SUM(bytes) FROM (\(eligibleSQL(extraWhere: ""))) GROUP BY pack_id;",
        [.real(now)]
      ) { row in (row.text(0), Int(row.int(1)), row.int(2)) }) ?? []
      var byId: [String: (Int, Int64)] = [:]
      for (id, count, bytes) in totals {
        byId[id] = (count, bytes)
      }
      return PackRules.defs.map { def in
        let (count, bytes) = byId[def.id] ?? (0, 0)
        var samples: [String] = []
        if count > 0 {
          samples = (try? queryRaw(
            "\(eligibleSQL(extraWhere: "AND r.pack_id = ?")) ORDER BY a.created_at DESC LIMIT ?;",
            [.real(now), .text(def.id), .int(Int64(sampleCount))]
          ) { $0.text(1) }) ?? []
        }
        return PackSummary(id: def.id, count: count, bytes: bytes, sampleIds: samples)
      }
    }
  }

  func packAssets(packId: String, now: Double, offset: Int, limit: Int) -> [IndexedAsset] {
    queue.sync {
      (try? queryRaw(
        "\(eligibleSQL(extraWhere: "AND r.pack_id = ?")) ORDER BY a.created_at DESC LIMIT ? OFFSET ?;",
        [.real(now), .text(packId), .int(Int64(limit)), .int(Int64(offset))]
      ) { row in
        IndexedAsset(
          id: row.text(1),
          createdAt: row.double(2),
          width: Int(row.int(3)),
          height: Int(row.int(4)),
          bytes: row.int(5)
        )
      }) ?? []
    }
  }

  /// The pack each asset currently counts in, for recording a clear.
  func primaryPacks(for ids: [String]) -> [String: String] {
    guard !ids.isEmpty else { return [:] }
    return queue.sync {
      var result: [String: String] = [:]
      for chunk in ids.chunked(into: 500) {
        let placeholders = Array(repeating: "?", count: chunk.count).joined(separator: ",")
        let rows = (try? queryRaw(
          """
          SELECT asset_id, pack_id FROM (
            SELECT h.asset_id, h.pack_id,
              ROW_NUMBER() OVER (PARTITION BY h.asset_id ORDER BY d.priority ASC) AS rn
            FROM pack_hits h JOIN pack_defs d ON d.id = h.pack_id
            WHERE h.asset_id IN (\(placeholders))
          ) WHERE rn = 1;
          """,
          chunk.map { SQLValue.text($0) }
        ) { ($0.text(0), $0.text(1)) }) ?? []
        for (assetId, packId) in rows {
          result[assetId] = packId
        }
      }
      return result
    }
  }

  // MARK: - Word search

  /// Photos that match a word search, after the same safety rails as packs. A photo can match
  /// many words and can also sit in a pack. Photos with no scan result never match, except
  /// screenshots on "on this day".
  private func searchSQL(_ query: WordQuery, now: Double, today: (monthDay: String, year: String))
    -> (sql: String, params: [SQLValue])?
  {
    var matches: [String] = []
    var params: [SQLValue] = []
    if !query.labels.isEmpty {
      let placeholders = Array(repeating: "?", count: query.labels.count).joined(separator: ",")
      matches.append(
        "a.id IN (SELECT asset_id FROM label_hits WHERE confidence >= ? AND label IN (\(placeholders)))"
      )
      params.append(.real(query.minConfidence))
      params += query.labels.map { SQLValue.text($0) }
    }
    if !query.flags.isEmpty {
      let placeholders = Array(repeating: "?", count: query.flags.count).joined(separator: ",")
      matches.append("a.id IN (SELECT asset_id FROM flag_hits WHERE flag IN (\(placeholders)))")
      params += query.flags.map { SQLValue.text($0) }
    }
    if query.onThisDay {
      matches.append(
        """
        (strftime('%m-%d', a.created_at, 'unixepoch', 'localtime') = ?
          AND strftime('%Y', a.created_at, 'unixepoch', 'localtime') < ?)
        """
      )
      params += [.text(today.monthDay), .text(today.year)]
    }
    guard !matches.isEmpty else { return nil }
    let sql = """
      SELECT a.id AS id, a.created_at AS created_at, a.width AS width, a.height AS height,
        COALESCE(a.bytes, 0) AS bytes
      FROM assets a
      LEFT JOIN signals s ON s.asset_id = a.id
      LEFT JOIN decisions k ON k.asset_id = a.id
      WHERE a.is_favorite = 0
        AND a.in_album = 0
        AND a.is_edited = 0
        AND a.is_live = 0
        AND a.is_burst = 0
        AND k.asset_id IS NULL
        AND (a.is_screenshot = 1 OR (s.asset_id IS NOT NULL AND s.has_face = 0))
        AND a.created_at <= ?
        AND (\(matches.joined(separator: " OR ")))
      """
    let cutoff = now - Double(query.minAgeDays) * 86400.0
    return (sql, [.real(cutoff)] + params)
  }

  func searchSummaries(
    _ queries: [WordQuery],
    now: Double,
    today: (monthDay: String, year: String),
    sampleCount: Int
  ) -> [SearchSummary] {
    queue.sync {
      queries.map { (query: WordQuery) -> SearchSummary in
        guard let built = searchSQL(query, now: now, today: today) else {
          return SearchSummary(count: 0, bytes: 0, sampleIds: [])
        }
        // One pass: the newest photos, each row carrying the totals for the whole result.
        let rows = (try? queryRaw(
          """
          SELECT id, COUNT(*) OVER (), SUM(bytes) OVER ()
          FROM (\(built.sql)) ORDER BY created_at DESC LIMIT ?;
          """,
          built.params + [.int(Int64(max(1, sampleCount)))]
        ) { row in (row.text(0), Int(row.int(1)), row.int(2)) }) ?? []
        guard let first = rows.first else {
          return SearchSummary(count: 0, bytes: 0, sampleIds: [])
        }
        return SearchSummary(count: first.1, bytes: first.2, sampleIds: rows.map { $0.0 })
      }
    }
  }

  func searchAssets(
    _ query: WordQuery,
    now: Double,
    today: (monthDay: String, year: String),
    offset: Int,
    limit: Int
  ) -> [IndexedAsset] {
    queue.sync {
      guard let built = searchSQL(query, now: now, today: today) else { return [] }
      return (try? queryRaw(
        "\(built.sql) ORDER BY a.created_at DESC LIMIT ? OFFSET ?;",
        built.params + [.int(Int64(limit)), .int(Int64(offset))]
      ) { row in
        IndexedAsset(
          id: row.text(0),
          createdAt: row.double(1),
          width: Int(row.int(2)),
          height: Int(row.int(3)),
          bytes: row.int(4)
        )
      }) ?? []
    }
  }

  // MARK: - Fetch and the stash

  /// Photos that fetch may show, newest first: the same safety rails as packs, at least
  /// `minAgeDays` old, and not kept. Photos with no scan result are left out, except
  /// screenshots, because the face check needs the scan. `before` is the last photo already
  /// dealt, so paging does not skip photos when some are kept or fed in between.
  func feedableAssets(
    now: Double,
    minAgeDays: Int,
    before: (createdAt: Double, id: String)?,
    limit: Int
  ) -> [IndexedAsset] {
    queue.sync {
      var sql = """
        SELECT a.id, a.created_at, a.width, a.height, COALESCE(a.bytes, 0)
        FROM assets a
        LEFT JOIN signals s ON s.asset_id = a.id
        LEFT JOIN decisions k ON k.asset_id = a.id
        WHERE a.is_favorite = 0
          AND a.in_album = 0
          AND a.is_edited = 0
          AND a.is_live = 0
          AND a.is_burst = 0
          AND k.asset_id IS NULL
          AND (a.is_screenshot = 1 OR (s.asset_id IS NOT NULL AND s.has_face = 0))
          AND a.created_at <= ?
        """
      var params: [SQLValue] = [.real(now - Double(minAgeDays) * 86400.0)]
      if let before {
        sql += " AND (a.created_at < ? OR (a.created_at = ? AND a.id < ?))"
        params += [.real(before.createdAt), .real(before.createdAt), .text(before.id)]
      }
      sql += " ORDER BY a.created_at DESC, a.id DESC LIMIT ?;"
      params.append(.int(Int64(limit)))
      return (try? queryRaw(sql, params) { row in
        IndexedAsset(
          id: row.text(0),
          createdAt: row.double(1),
          width: Int(row.int(2)),
          height: Int(row.int(3)),
          bytes: row.int(4)
        )
      }) ?? []
    }
  }

  /// The stored creation time of one asset, in seconds, or nil when it is not in the index.
  func createdAt(of id: String) -> Double? {
    queue.sync {
      (try? queryRaw("SELECT created_at FROM assets WHERE id = ?;", [.text(id)]) { $0.double(0) })?.first
    }
  }

  /// The stash: photos the user kept, most recently kept first, and how many there are.
  /// Kept photos that have left the library are skipped.
  func keptAssets(offset: Int, limit: Int) -> (total: Int, assets: [IndexedAsset]) {
    queue.sync {
      let total = (try? queryRaw(
        "SELECT COUNT(*) FROM decisions k JOIN assets a ON a.id = k.asset_id WHERE k.decision = 'keep';"
      ) { Int($0.int(0)) })?.first ?? 0
      let assets = (try? queryRaw(
        """
        SELECT a.id, a.created_at, a.width, a.height, COALESCE(a.bytes, 0)
        FROM decisions k JOIN assets a ON a.id = k.asset_id
        WHERE k.decision = 'keep'
        ORDER BY k.decided_at DESC, a.id DESC LIMIT ? OFFSET ?;
        """,
        [.int(Int64(limit)), .int(Int64(offset))]
      ) { row in
        IndexedAsset(
          id: row.text(0),
          createdAt: row.double(1),
          width: Int(row.int(2)),
          height: Int(row.int(3)),
          bytes: row.int(4)
        )
      }) ?? []
      return (total, assets)
    }
  }

  // MARK: - Safety rail inputs

  /// Assets among `ids` with a detected face that are not screenshots.
  func faceAssets(in ids: [String]) -> Set<String> {
    guard !ids.isEmpty else { return [] }
    return queue.sync {
      var result = Set<String>()
      for chunk in ids.chunked(into: 500) {
        let placeholders = Array(repeating: "?", count: chunk.count).joined(separator: ",")
        let rows = (try? queryRaw(
          """
          SELECT a.id FROM assets a JOIN signals s ON s.asset_id = a.id
          WHERE a.id IN (\(placeholders)) AND s.has_face = 1 AND a.is_screenshot = 0;
          """,
          chunk.map { SQLValue.text($0) }
        ) { $0.text(0) }) ?? []
        result.formUnion(rows)
      }
      return result
    }
  }

  /// Assets among `ids` that were never scanned and are not screenshots. Without a scan
  /// there is no face check, so these are never deleted.
  func unscannedNonScreenshots(in ids: [String]) -> Set<String> {
    guard !ids.isEmpty else { return [] }
    return queue.sync {
      var result = Set<String>()
      for chunk in ids.chunked(into: 500) {
        let placeholders = Array(repeating: "?", count: chunk.count).joined(separator: ",")
        let rows = (try? queryRaw(
          """
          SELECT a.id FROM assets a LEFT JOIN signals s ON s.asset_id = a.id
          WHERE a.id IN (\(placeholders)) AND a.is_screenshot = 0 AND s.asset_id IS NULL;
          """,
          chunk.map { SQLValue.text($0) }
        ) { $0.text(0) }) ?? []
        result.formUnion(rows)
      }
      // Ids missing from the index entirely are also unknown.
      let known = (try? self.knownIds(ids)) ?? []
      for id in ids where !known.contains(id) {
        result.insert(id)
      }
      return result
    }
  }

  private func knownIds(_ ids: [String]) throws -> Set<String> {
    var result = Set<String>()
    for chunk in ids.chunked(into: 500) {
      let placeholders = Array(repeating: "?", count: chunk.count).joined(separator: ",")
      let rows = try queryRaw(
        "SELECT id FROM assets WHERE id IN (\(placeholders));",
        chunk.map { SQLValue.text($0) }
      ) { $0.text(0) }
      result.formUnion(rows)
    }
    return result
  }

  /// Assets among `ids` that the user marked keep or never suggest.
  func decidedAssets(in ids: [String]) -> Set<String> {
    guard !ids.isEmpty else { return [] }
    return queue.sync {
      var result = Set<String>()
      for chunk in ids.chunked(into: 500) {
        let placeholders = Array(repeating: "?", count: chunk.count).joined(separator: ",")
        let rows = (try? queryRaw(
          "SELECT asset_id FROM decisions WHERE asset_id IN (\(placeholders));",
          chunk.map { SQLValue.text($0) }
        ) { $0.text(0) }) ?? []
        result.formUnion(rows)
      }
      return result
    }
  }

  func bytes(for ids: [String]) -> [String: Int64] {
    guard !ids.isEmpty else { return [:] }
    return queue.sync {
      var result: [String: Int64] = [:]
      for chunk in ids.chunked(into: 500) {
        let placeholders = Array(repeating: "?", count: chunk.count).joined(separator: ",")
        let rows = (try? queryRaw(
          "SELECT id, bytes FROM assets WHERE id IN (\(placeholders)) AND bytes IS NOT NULL;",
          chunk.map { SQLValue.text($0) }
        ) { ($0.text(0), $0.int(1)) }) ?? []
        for (id, bytes) in rows {
          result[id] = bytes
        }
      }
      return result
    }
  }

  // MARK: - Decisions and clears

  func setDecision(assetId: String, decision: String?, now: Double) throws {
    try queue.sync {
      if let decision {
        try runRaw(
          "INSERT OR REPLACE INTO decisions (asset_id, decision, decided_at) VALUES (?, ?, ?);",
          [.text(assetId), .text(decision), .real(now)]
        )
      } else {
        try runRaw("DELETE FROM decisions WHERE asset_id = ?;", [.text(assetId)])
      }
    }
  }

  /// Removes deleted assets from the index and records one clear per pack.
  func recordClear(deletedIds: [String], packOf: [String: String], bytesOf: [String: Int64], now: Double) throws {
    try queue.sync {
      try inTransaction {
        var perPack: [String: (Int, Int64)] = [:]
        for id in deletedIds {
          let pack = packOf[id] ?? "unknown"
          let current = perPack[pack] ?? (0, 0)
          perPack[pack] = (current.0 + 1, current.1 + (bytesOf[id] ?? 0))
        }
        for (pack, totals) in perPack {
          try runRaw(
            "INSERT INTO clears (pack_id, count, bytes, cleared_at) VALUES (?, ?, ?, ?);",
            [.text(pack), .int(Int64(totals.0)), .int(totals.1), .real(now)]
          )
        }
        for chunk in deletedIds.chunked(into: 500) {
          let placeholders = Array(repeating: "?", count: chunk.count).joined(separator: ",")
          let params = chunk.map { SQLValue.text($0) }
          try runRaw("DELETE FROM signals WHERE asset_id IN (\(placeholders));", params)
          try runRaw("DELETE FROM pack_hits WHERE asset_id IN (\(placeholders));", params)
          try runRaw("DELETE FROM label_hits WHERE asset_id IN (\(placeholders));", params)
          try runRaw("DELETE FROM flag_hits WHERE asset_id IN (\(placeholders));", params)
          try runRaw("DELETE FROM assets WHERE id IN (\(placeholders));", params)
        }
      }
    }
  }

  /// Every photo cleared since install, and their bytes.
  func clearTotals() -> (count: Int, bytes: Int64) {
    queue.sync {
      let rows = (try? queryRaw(
        "SELECT COALESCE(SUM(count), 0), COALESCE(SUM(bytes), 0) FROM clears;"
      ) { (Int($0.int(0)), $0.int(1)) }) ?? []
      return rows.first ?? (0, 0)
    }
  }

  /// Snacks eaten since install: one per snack per feed. Photos fed from Play fetch or word
  /// search that belong to no snack are recorded as "unknown" and do not count.
  func snackClearCount() -> Int {
    queue.sync {
      let rows = (try? queryRaw(
        "SELECT COUNT(*) FROM clears WHERE pack_id <> 'unknown';"
      ) { Int($0.int(0)) }) ?? []
      return rows.first ?? 0
    }
  }

  // MARK: - Meta

  func metaValue(_ key: String) -> String? {
    queue.sync {
      (try? queryRaw("SELECT value FROM meta WHERE key = ?;", [.text(key)]) { $0.text(0) })?.first
    }
  }

  func setMetaValue(_ key: String, _ value: String) {
    queue.sync {
      _ = try? runRaw("INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?);", [.text(key), .text(value)])
    }
  }

  func removeMetaValue(_ key: String) {
    queue.sync {
      _ = try? runRaw("DELETE FROM meta WHERE key = ?;", [.text(key)])
    }
  }

  // MARK: - Raw helpers (call only on `queue`)

  private func execRaw(_ sql: String) throws {
    var errorMessage: UnsafeMutablePointer<CChar>?
    if sqlite3_exec(db, sql, nil, nil, &errorMessage) != SQLITE_OK {
      let message = errorMessage.map { String(cString: $0) } ?? "unknown"
      sqlite3_free(errorMessage)
      throw IndexError(description: "SQL failed: \(message)")
    }
  }

  private func prepare(_ sql: String, _ params: [SQLValue]) throws -> OpaquePointer {
    var stmt: OpaquePointer?
    guard sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK, let prepared = stmt else {
      throw IndexError(description: "Prepare failed: \(String(cString: sqlite3_errmsg(db)))")
    }
    for (offset, value) in params.enumerated() {
      let index = Int32(offset + 1)
      switch value {
      case .int(let number):
        sqlite3_bind_int64(prepared, index, number)
      case .real(let number):
        sqlite3_bind_double(prepared, index, number)
      case .text(let string):
        sqlite3_bind_text(prepared, index, string, -1, sqliteTransient)
      case .null:
        sqlite3_bind_null(prepared, index)
      }
    }
    return prepared
  }

  private func runRaw(_ sql: String, _ params: [SQLValue] = []) throws {
    let stmt = try prepare(sql, params)
    defer { sqlite3_finalize(stmt) }
    let result = sqlite3_step(stmt)
    guard result == SQLITE_DONE || result == SQLITE_ROW else {
      throw IndexError(description: "Step failed: \(String(cString: sqlite3_errmsg(db)))")
    }
  }

  private func queryRaw<T>(_ sql: String, _ params: [SQLValue] = [], _ map: (SQLRow) -> T) throws -> [T] {
    let stmt = try prepare(sql, params)
    defer { sqlite3_finalize(stmt) }
    var rows: [T] = []
    while true {
      let result = sqlite3_step(stmt)
      if result == SQLITE_ROW {
        rows.append(map(SQLRow(stmt: stmt)))
      } else if result == SQLITE_DONE {
        break
      } else {
        throw IndexError(description: "Query failed: \(String(cString: sqlite3_errmsg(db)))")
      }
    }
    return rows
  }

  private func inTransaction(_ body: () throws -> Void) throws {
    try execRaw("BEGIN IMMEDIATE;")
    do {
      try body()
      try execRaw("COMMIT;")
    } catch {
      try? execRaw("ROLLBACK;")
      throw error
    }
  }
}

extension Array {
  func chunked(into size: Int) -> [[Element]] {
    guard size > 0 else { return [self] }
    return stride(from: 0, to: count, by: size).map { start in
      Array(self[start..<Swift.min(start + size, count)])
    }
  }
}
