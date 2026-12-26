CREATE TABLE home_entries (
  id TEXT PRIMARY KEY,
  child_id TEXT NOT NULL REFERENCES children(id),
  author TEXT NOT NULL REFERENCES users(id),
  request_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('activity','event')),
  day TEXT,
  starts TEXT,
  content TEXT,
  UNIQUE(author,request_id),
  CHECK ((content IS NULL AND day IS NULL AND starts IS NULL) OR
    (content IS NOT NULL AND length(trim(content)) BETWEEN 1 AND 250
     AND day IS NOT NULL AND date(day) IS day AND starts IS NOT NULL AND strftime('%H:%M',starts) IS starts))
) STRICT;
CREATE INDEX home_week ON home_entries(child_id,author,day,starts,id) WHERE content IS NOT NULL;
