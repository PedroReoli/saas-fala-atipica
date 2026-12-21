CREATE TABLE support_cases (
  id TEXT PRIMARY KEY,
  pro_id TEXT NOT NULL REFERENCES users(id),
  request_id TEXT NOT NULL,
  category TEXT NOT NULL CHECK(category IN ('license','statement','access','training','technical')),
  status TEXT NOT NULL CHECK(status IN ('received','review','resolved','closed')),
  version INTEGER NOT NULL CHECK(version BETWEEN 1 AND 3),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(pro_id, request_id)
) STRICT;
CREATE UNIQUE INDEX support_open_per_topic ON support_cases(pro_id, category) WHERE status IN ('received','review');
CREATE INDEX support_by_pro ON support_cases(pro_id, created_at DESC, id DESC);
CREATE INDEX support_by_status ON support_cases(status, created_at, id);
