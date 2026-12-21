CREATE TABLE workforce_mfa (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  iv BLOB NOT NULL CHECK(length(iv)=12),
  ciphertext BLOB NOT NULL CHECK(length(ciphertext)=32),
  tag BLOB NOT NULL CHECK(length(tag)=16),
  last_step INTEGER NOT NULL DEFAULT -1
) STRICT;
DELETE FROM auth_sessions WHERE user_id IN (SELECT id FROM users WHERE role IN ('pro','manager'));
