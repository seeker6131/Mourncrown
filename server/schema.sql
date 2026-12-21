-- Life City online (D1). Google ids are stored only as a SHA-256 hash.
CREATE TABLE IF NOT EXISTS accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  google TEXT NOT NULL UNIQUE,
  name TEXT,
  name_key TEXT UNIQUE,
  created INTEGER NOT NULL,
  seen INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,          -- SHA-256 of the session token
  account INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_account ON sessions(account);
CREATE TABLE IF NOT EXISTS saves (
  account INTEGER PRIMARY KEY,
  data TEXT NOT NULL,              -- Marshalls.variant_to_base64 of the game's save dictionary
  updated INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS devs (
  account INTEGER PRIMARY KEY      -- developer accounts (set at Google sign-in from a hashed email list in worker.js)
);
-- back office (/admin): game errors sent by browsers, bug reports from players, server exceptions
CREATE TABLE IF NOT EXISTS logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,
  kind TEXT NOT NULL,              -- error / report / server
  account INTEGER,
  src TEXT,                        -- SHA-256 of the sender's IP and the day (not the IP itself), for flood limits
  msg TEXT NOT NULL,
  ctx TEXT
);
CREATE INDEX IF NOT EXISTS logs_at ON logs(at);
CREATE INDEX IF NOT EXISTS logs_src ON logs(src, at);
-- a small readable summary of each save (coins, hunger ...) for the back office (the save itself is a Godot blob)
CREATE TABLE IF NOT EXISTS stats (
  account INTEGER PRIMARY KEY,
  data TEXT NOT NULL,
  updated INTEGER NOT NULL
)
;
-- accounts that have a Google sign-in (the others are guest accounts that can still link one)
CREATE TABLE IF NOT EXISTS glinks (
  account INTEGER PRIMARY KEY
);

-- the bank: what each player keeps there (never part of the game save, so a lost or reset save does not lose it)
CREATE TABLE IF NOT EXISTS bank (
  account INTEGER PRIMARY KEY,
  coins INTEGER NOT NULL DEFAULT 0,
  gold INTEGER NOT NULL DEFAULT 0,
  updated INTEGER NOT NULL
);
-- every deposit ("in") and withdrawal ("out"): op is unique, so sending one twice changes nothing.
-- posted = taken into / out of the balance, applied (withdrawals) = the player's save has the money
CREATE TABLE IF NOT EXISTS bank_log (
  op TEXT PRIMARY KEY,
  account INTEGER NOT NULL,
  kind TEXT NOT NULL,
  coins INTEGER NOT NULL,
  gold INTEGER NOT NULL,
  fee_coins INTEGER NOT NULL DEFAULT 0,
  fee_gold INTEGER NOT NULL DEFAULT 0,
  at INTEGER NOT NULL,
  posted INTEGER NOT NULL DEFAULT 0,
  applied INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS bank_log_account ON bank_log (account, at);

-- closed beta whitelist: accounts allowed in while the gate is on (developer accounts always are)
CREATE TABLE IF NOT EXISTS whitelist (account INTEGER PRIMARY KEY, added INTEGER NOT NULL, note TEXT);
-- Google addresses invited before they have an account: only SHA-256 of "citylife-wl:" + address is kept
CREATE TABLE IF NOT EXISTS wl_emails (hash TEXT PRIMARY KEY, added INTEGER NOT NULL, note TEXT);
-- switches the back office can flip (gate = on / off)
CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT NOT NULL);

-- CBT applications: a Google-signed-in player taps apply and the team approves them into the whitelist
CREATE TABLE IF NOT EXISTS applications (account INTEGER PRIMARY KEY, at INTEGER NOT NULL, platform TEXT);
-- a masked hint of the Google address (like ab***@gmail.com) so the team can tell applicants apart
CREATE TABLE IF NOT EXISTS ahint (account INTEGER PRIMARY KEY, hint TEXT NOT NULL);
-- the game state of each account, kept and changed only by the server (econ.js): money, bank, bag, clothes, farm
CREATE TABLE IF NOT EXISTS gstate (account INTEGER PRIMARY KEY, ver INTEGER NOT NULL, data TEXT NOT NULL, updated INTEGER NOT NULL);
-- what the team changed by hand in a player's state (who, when, what and why)
CREATE TABLE IF NOT EXISTS alog (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, account INTEGER NOT NULL, by INTEGER, what TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS alog_account ON alog (account, at);
-- friends between players: one row each way (account's list has other), made when a request is accepted
CREATE TABLE IF NOT EXISTS pfriend (account INTEGER NOT NULL, other INTEGER NOT NULL, since INTEGER NOT NULL, PRIMARY KEY (account, other));
-- friend requests waiting for an answer: account asked other
CREATE TABLE IF NOT EXISTS fask (account INTEGER NOT NULL, other INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (account, other));
CREATE INDEX IF NOT EXISTS fask_other ON fask (other, at);
-- private messages between friends (account wrote to other), kept 30 days
CREATE TABLE IF NOT EXISTS dm (id INTEGER PRIMARY KEY AUTOINCREMENT, account INTEGER NOT NULL, other INTEGER NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL, seen INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS dm_pair ON dm (account, other, at);
CREATE INDEX IF NOT EXISTS dm_unread ON dm (other, seen);
-- a like for an outfit (account liked other's look), one per pair per Thai day, week = Monday-to-Sunday week number
CREATE TABLE IF NOT EXISTS flike (account INTEGER NOT NULL, other INTEGER NOT NULL, day INTEGER NOT NULL, week INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (account, other, day));
CREATE INDEX IF NOT EXISTS flike_week ON flike (week, other);
CREATE INDEX IF NOT EXISTS flike_day ON flike (account, day);
-- each finished week's fashion top 3 (rank 0 = the week was settled), written with the prize in one transaction
CREATE TABLE IF NOT EXISTS fwin (week INTEGER NOT NULL, rank INTEGER NOT NULL, account INTEGER NOT NULL, likes INTEGER NOT NULL, prize INTEGER NOT NULL, PRIMARY KEY (week, rank));
-- bug reports from players (the report window in the game): the kind, what happened in their words, what the game
-- knew then (ctx, JSON: version, device, screen, zone, position, recent messages and errors) and the team's work on it
CREATE TABLE IF NOT EXISTS reports (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, account INTEGER, src TEXT, cat TEXT NOT NULL,
  msg TEXT NOT NULL, ctx TEXT, imgs INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'new', note TEXT, updated INTEGER, handler INTEGER);
CREATE INDEX IF NOT EXISTS reports_status ON reports (status, id);
CREATE INDEX IF NOT EXISTS reports_account ON reports (account, at);
CREATE INDEX IF NOT EXISTS reports_src ON reports (src, at);
-- a report's pictures (the game's screen or a photo from the device), base64, JPEG / PNG / WebP checked by their first bytes.
-- size = the length of data, kept so the server can hold all pictures under a budget without reading them
CREATE TABLE IF NOT EXISTS report_imgs (report INTEGER NOT NULL, n INTEGER NOT NULL, mime TEXT NOT NULL, size INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL,
  PRIMARY KEY (report, n));
-- top-ups: every gold credit, kept for good (not reset when the open beta starts). ref = the slip's transRef
-- (unique, so one slip pays once) or 'team:..' for gold the team gave or took. Baht in satang. sender = the name and
-- bank on the slip (for the team when a player asks). by = the team member for 'team:' rows
CREATE TABLE IF NOT EXISTS topups (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, account INTEGER NOT NULL, ref TEXT NOT NULL UNIQUE,
  satang INTEGER NOT NULL DEFAULT 0, gold INTEGER NOT NULL, slip_at TEXT, sender TEXT, bank TEXT, by INTEGER, note TEXT, img TEXT);
CREATE INDEX IF NOT EXISTS topups_account ON topups (account, at);
CREATE INDEX IF NOT EXISTS topups_at ON topups (at);
-- slips that did not pay (and the ones that did), for the limits and for the team: code = why, img = SHA-256 of the
-- picture (the same picture is not sent to Thunder twice), asked = Thunder was asked (it costs quota). Kept 60 days
CREATE TABLE IF NOT EXISTS topup_tries (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, account INTEGER NOT NULL, img TEXT NOT NULL,
  code TEXT NOT NULL, msg TEXT, ref TEXT, satang INTEGER, asked INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS topup_tries_account ON topup_tries (account, at);
CREATE INDEX IF NOT EXISTS topup_tries_img ON topup_tries (img, at);
CREATE INDEX IF NOT EXISTS topup_tries_at ON topup_tries (at);
-- the closed beta as it was just before the wipe for the open beta (back office: ล้างข้อมูล CBT), one copy per account
CREATE TABLE IF NOT EXISTS gstate_cbt (account INTEGER PRIMARY KEY, ver INTEGER NOT NULL, data TEXT NOT NULL, updated INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS bank_log_cbt (op TEXT PRIMARY KEY, account INTEGER NOT NULL, kind TEXT NOT NULL, coins INTEGER NOT NULL, gold INTEGER NOT NULL,
  fee_coins INTEGER NOT NULL DEFAULT 0, fee_gold INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, posted INTEGER NOT NULL DEFAULT 0, applied INTEGER NOT NULL DEFAULT 0);
