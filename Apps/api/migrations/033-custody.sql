CREATE TABLE admin_custody (
 admin_id TEXT PRIMARY KEY REFERENCES admin_accounts(id),
 first_key TEXT NOT NULL,
 second_key TEXT NOT NULL CHECK(first_key<>second_key),
 challenge TEXT, pending_hash TEXT, deadline INTEGER,
 CHECK ((challenge IS NULL AND pending_hash IS NULL AND deadline IS NULL)
   OR (challenge IS NOT NULL AND pending_hash IS NOT NULL AND deadline IS NOT NULL))
) STRICT;
CREATE TRIGGER protect_custody_keys BEFORE UPDATE OF admin_id,first_key,second_key ON admin_custody
 BEGIN SELECT RAISE(ABORT,'immutable'); END;
CREATE TRIGGER preserve_custody BEFORE DELETE ON admin_custody
 BEGIN SELECT RAISE(ABORT,'immutable'); END;
