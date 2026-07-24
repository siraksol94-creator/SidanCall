// Local SQLite DB. Same pattern as your other projects (better-sqlite3 sync API).
// One file at backend/sidancall.db. Schema is idempotent — CREATE TABLE IF NOT EXISTS
// so restarts are safe and each phase adds columns via ALTER TABLE guards.
const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'sidancall.db');
const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initDB() {
  db.exec(`
    -- Users: phone-first auth. Balance kept in ZMW ngwee (integer) to avoid
    -- floating-point round-off on every call charge. 100 ngwee = K1.
    CREATE TABLE IF NOT EXISTS users (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      phone             TEXT UNIQUE NOT NULL,
      name              TEXT,
      pin_hash          TEXT,
      balance_ngwee     INTEGER NOT NULL DEFAULT 0,
      status            TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','suspended','banned')),
      created_at        TEXT DEFAULT (datetime('now')),
      updated_at        TEXT DEFAULT (datetime('now')),
      last_login_at     TEXT
    );

    -- OTP challenges. Each row = one attempt. Purged after use or expiry.
    CREATE TABLE IF NOT EXISTS otp_codes (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      phone       TEXT NOT NULL,
      code        TEXT NOT NULL,
      expires_at  TEXT NOT NULL,
      consumed_at TEXT,
      ip          TEXT,
      created_at  TEXT DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_otp_phone ON otp_codes(phone, expires_at);

    -- Money in / money out. Every balance change writes a row here.
    -- 'topup' = mobile-money purchase, 'call' = per-minute deduction while a
    -- call is live, 'refund' = admin credit back, 'adjustment' = manual.
    CREATE TABLE IF NOT EXISTS transactions (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id        INTEGER NOT NULL REFERENCES users(id),
      kind           TEXT NOT NULL CHECK(kind IN ('topup','call','refund','adjustment','fee')),
      amount_ngwee   INTEGER NOT NULL,
      balance_after  INTEGER NOT NULL,
      reference      TEXT,
      note           TEXT,
      created_at     TEXT DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_txn_user ON transactions(user_id, created_at);

    -- Rate table. Longest-prefix match on the destination number decides
    -- the per-minute rate. Rates in ngwee-per-minute (charge to user, not
    -- Voxbeam cost — that's separate for the reporting side).
    CREATE TABLE IF NOT EXISTS rates (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      country          TEXT NOT NULL,
      destination      TEXT NOT NULL,
      prefix           TEXT NOT NULL,
      rate_ngwee_min   INTEGER NOT NULL,
      cost_ngwee_min   INTEGER,
      active           INTEGER NOT NULL DEFAULT 1,
      updated_at       TEXT DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_rates_prefix ON rates(prefix, active);

    -- Call Detail Records. Written by Asterisk (via AMI webhook or CDR file
    -- ingestion) after each call ends. Backend also writes an in-progress
    -- row on call start so we can auto-hangup at balance = 0.
    CREATE TABLE IF NOT EXISTS calls (
      id                 INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id            INTEGER NOT NULL REFERENCES users(id),
      dest_number        TEXT NOT NULL,
      dest_country       TEXT,
      status             TEXT NOT NULL CHECK(status IN ('ringing','answered','ended','failed')),
      rate_ngwee_min     INTEGER,
      started_at         TEXT DEFAULT (datetime('now')),
      answered_at        TEXT,
      ended_at           TEXT,
      duration_sec       INTEGER NOT NULL DEFAULT 0,
      cost_ngwee         INTEGER NOT NULL DEFAULT 0,
      asterisk_channel   TEXT,
      hangup_cause       TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_calls_user ON calls(user_id, started_at DESC);
    CREATE INDEX IF NOT EXISTS idx_calls_status ON calls(status);
  `);

  // Seed the two Eritrea rates from the Voxbeam sheet so the first call
  // has something to look up. Everything else added via admin/import later.
  const rateCount = db.prepare(`SELECT COUNT(*) AS n FROM rates`).get().n;
  if (rateCount === 0) {
    const ins = db.prepare(`
      INSERT INTO rates (country, destination, prefix, rate_ngwee_min, cost_ngwee_min)
      VALUES (?, ?, ?, ?, ?)
    `);
    // Rates in ngwee (1 ZMW = 100 ngwee). USD converted at ~24 ZMW/USD.
    // Voxbeam cost $0.2111 ≈ ZMW 5.07 = 507 ngwee. Charge K7 = 700 ngwee.
    ins.run('Eritrea', 'Eritrea Mobile', '2917', 700, 507);
    ins.run('Eritrea', 'Eritrea Fixed',  '2911', 720, 538);
    // Zambia mobile (test destination): ~$0.05 cost → K1.20 cost = 120 ngwee.
    // Charge K2.50 = 250 ngwee.
    ins.run('Zambia',  'Zambia Mobile',  '2609', 250, 120);
    console.log('[db] seeded initial rates: Eritrea Mobile/Fixed + Zambia Mobile');
  }
}

initDB();
module.exports = db;
