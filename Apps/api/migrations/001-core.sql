CREATE TABLE users (
  id TEXT PRIMARY KEY CHECK (length(trim(id)) BETWEEN 1 AND 128),
  email TEXT NOT NULL UNIQUE COLLATE NOCASE CHECK (length(email) BETWEEN 3 AND 254),
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  role TEXT NOT NULL CHECK (role IN ('kid', 'tutor', 'pro', 'manager')),
  password_hash TEXT NOT NULL
) STRICT;

CREATE TABLE children (
  id TEXT PRIMARY KEY CHECK (length(trim(id)) BETWEEN 1 AND 128),
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120)
) STRICT;

CREATE TABLE links (
  user_id TEXT NOT NULL REFERENCES users(id),
  child_id TEXT NOT NULL REFERENCES children(id),
  revoked_at TEXT,
  PRIMARY KEY (user_id, child_id)
) STRICT;

CREATE INDEX links_by_child ON links(child_id, user_id);

CREATE TABLE audit (
  id INTEGER PRIMARY KEY,
  actor_id TEXT REFERENCES users(id),
  action TEXT NOT NULL CHECK (length(trim(action)) > 0),
  resource_id TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;

CREATE TABLE auth_sessions (
  token_hash TEXT PRIMARY KEY CHECK (length(token_hash) = 64),
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL CHECK (expires_at > created_at)
) STRICT;

CREATE INDEX auth_sessions_by_user ON auth_sessions(user_id);
CREATE INDEX auth_sessions_by_expiry ON auth_sessions(expires_at);

CREATE TABLE login_attempts (
  account_hash TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL CHECK (attempts > 0),
  until_ms INTEGER NOT NULL
) STRICT;

CREATE INDEX login_attempts_by_expiry ON login_attempts(until_ms);
