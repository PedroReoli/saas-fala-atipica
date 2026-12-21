CREATE TABLE team_channels (
  id TEXT PRIMARY KEY,
  child_id TEXT NOT NULL REFERENCES children(id),
  first_id TEXT NOT NULL REFERENCES users(id),
  second_id TEXT NOT NULL REFERENCES users(id),
  tutor_id TEXT NOT NULL REFERENCES users(id),
  granted_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  closed_at TEXT,
  closed_by TEXT REFERENCES users(id),
  CHECK(first_id < second_id)
) STRICT;
CREATE UNIQUE INDEX team_open ON team_channels(child_id,first_id,second_id) WHERE closed_at IS NULL;

CREATE TABLE team_messages (
  seq INTEGER PRIMARY KEY,
  channel_id TEXT NOT NULL REFERENCES team_channels(id),
  sender TEXT NOT NULL REFERENCES users(id),
  request_id TEXT NOT NULL,
  content TEXT NOT NULL CHECK(length(trim(content)) BETWEEN 1 AND 1000),
  sent_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(sender,request_id)
) STRICT;
CREATE INDEX team_history ON team_messages(channel_id,seq DESC);

CREATE TRIGGER team_unlink AFTER UPDATE OF revoked_at ON links WHEN NEW.revoked_at IS NOT NULL BEGIN
  UPDATE team_channels SET closed_at=CURRENT_TIMESTAMP WHERE child_id=NEW.child_id
    AND NEW.user_id IN (first_id,second_id,tutor_id) AND closed_at IS NULL;
END;
CREATE TRIGGER team_block AFTER INSERT ON blocked_accounts BEGIN
  UPDATE team_channels SET closed_at=CURRENT_TIMESTAMP WHERE NEW.user_id IN (first_id,second_id,tutor_id)
    AND closed_at IS NULL;
END;
CREATE TRIGGER team_suspend AFTER UPDATE ON pro_licenses
WHEN NEW.status!='active' OR OLD.expires_at<=strftime('%Y-%m-%dT%H:%M:%fZ','now') BEGIN
  UPDATE team_channels SET closed_at=CURRENT_TIMESTAMP WHERE NEW.pro_id IN (first_id,second_id)
    AND closed_at IS NULL;
END;
CREATE INDEX team_pair_versions ON team_channels(child_id,first_id,second_id);
