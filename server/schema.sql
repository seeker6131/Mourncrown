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
