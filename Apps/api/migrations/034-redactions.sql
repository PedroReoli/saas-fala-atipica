CREATE TABLE redactions (
 request_id TEXT PRIMARY KEY REFERENCES privacy_requests(id),
 user_id TEXT UNIQUE NOT NULL REFERENCES users(id),
 reviewer TEXT NOT NULL REFERENCES admin_accounts(id),
 executed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE TRIGGER redacted_stays_blocked BEFORE DELETE ON blocked_accounts
WHEN EXISTS (SELECT 1 FROM redactions WHERE user_id=OLD.user_id)
BEGIN SELECT RAISE(ABORT,'redacted'); END;
