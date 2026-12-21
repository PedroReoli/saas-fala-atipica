CREATE TABLE privacy_requests (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES users(id),
  kind TEXT NOT NULL CHECK(kind IN ('access','correct','remove','revoke')),
  state TEXT NOT NULL DEFAULT 'received' CHECK(state IN ('received','review','answered')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
) STRICT;
CREATE UNIQUE INDEX privacy_pending ON privacy_requests(account_id,kind) WHERE state<>'answered';
CREATE INDEX privacy_recent ON privacy_requests(created_at DESC,id DESC);
CREATE INDEX privacy_by_account ON privacy_requests(account_id,created_at DESC,id DESC);
