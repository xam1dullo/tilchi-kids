CREATE TABLE IF NOT EXISTS kids_progress (
  owner_id TEXT PRIMARY KEY,
  revision INTEGER NOT NULL DEFAULT 0,
  snapshot TEXT NOT NULL CHECK (json_valid(snapshot))
);

CREATE TABLE IF NOT EXISTS kids_google_identities (
  subject TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS kids_sessions (
  token_hash TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('guest', 'parent')),
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS kids_sessions_expiry ON kids_sessions(expires_at);
