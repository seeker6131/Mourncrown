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
)
