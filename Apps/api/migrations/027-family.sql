CREATE TABLE family_entries (
  id TEXT PRIMARY KEY,
  child_id TEXT NOT NULL REFERENCES children(id),
  author TEXT NOT NULL REFERENCES users(id),
  request_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('feeling','event','challenge','achievement','routine')),
  content TEXT,
  starts TEXT,
  reader TEXT REFERENCES users(id),
  created TEXT NOT NULL DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(author,request_id),
  CHECK(content IS NULL OR length(trim(content)) BETWEEN 1 AND 500),
  CHECK(reader IS NULL OR (reader<>author AND kind='routine' AND content IS NOT NULL)),
  CHECK(starts IS NULL OR (kind='routine' AND strftime('%H:%M',starts) IS starts))
) STRICT;
CREATE INDEX family_author ON family_entries(child_id,author,kind,created DESC);
CREATE INDEX family_reader ON family_entries(child_id,reader,starts) WHERE reader IS NOT NULL;

CREATE TRIGGER family_unlink AFTER UPDATE OF revoked_at ON links
WHEN NEW.revoked_at IS NOT NULL BEGIN
  UPDATE family_entries SET reader=NULL WHERE child_id=NEW.child_id AND reader IS NOT NULL
    AND NEW.user_id IN (author,reader);
END;
CREATE TRIGGER family_block AFTER INSERT ON blocked_accounts BEGIN
  UPDATE family_entries SET reader=NULL WHERE reader IS NOT NULL AND NEW.user_id IN (author,reader);
END;
