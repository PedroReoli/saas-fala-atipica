-- A administração não é um quinto papel clínico e nunca entra em links.
CREATE TABLE admin_accounts (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  google_sub TEXT UNIQUE
) STRICT;
CREATE TABLE admin_sessions (
  jti TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL REFERENCES admin_accounts(id),
  expires_at INTEGER NOT NULL
) STRICT;
CREATE INDEX admin_expiry ON admin_sessions(expires_at);
CREATE TABLE google_exchanges (
  digest TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL
) STRICT;
ALTER TABLE audit ADD COLUMN admin_id TEXT REFERENCES admin_accounts(id);

CREATE TABLE blocked_accounts (
  user_id TEXT PRIMARY KEY REFERENCES users(id),
  blocked_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE TRIGGER block_sessions AFTER INSERT ON blocked_accounts BEGIN
  DELETE FROM auth_sessions WHERE user_id=NEW.user_id;
END;

CREATE TABLE commercial_licenses (
  org_id TEXT PRIMARY KEY REFERENCES orgs(id),
  plan TEXT NOT NULL CHECK(plan IN ('basic','plus','enterprise')),
  status TEXT NOT NULL CHECK(status IN ('active','suspended')),
  monthly_cents INTEGER NOT NULL CHECK(monthly_cents BETWEEN 0 AND 100000000),
  expires_at TEXT NOT NULL,
  version INTEGER NOT NULL CHECK(version>0)
) STRICT;
