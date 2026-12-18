-- City Life online (D1). Google ids are stored only as a SHA-256 hash.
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
