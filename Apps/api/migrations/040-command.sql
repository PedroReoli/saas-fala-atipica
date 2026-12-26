CREATE TABLE policy_changes(
 revision INTEGER PRIMARY KEY, actor TEXT NOT NULL REFERENCES admin_accounts(id),
 recorded TEXT NOT NULL DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 operation TEXT NOT NULL, target TEXT, previous TEXT, current TEXT
) STRICT;
CREATE TRIGGER policy_no_update BEFORE UPDATE ON policy_changes BEGIN SELECT RAISE(ABORT,'immutable'); END;
CREATE TRIGGER policy_no_delete BEFORE DELETE ON policy_changes BEGIN SELECT RAISE(ABORT,'immutable'); END;
CREATE TABLE release_targets(
 client TEXT PRIMARY KEY CHECK(client IN ('pro','institution','kids','tutors')),
 release TEXT NOT NULL
) STRICT;
CREATE TABLE bulletins(
 revision INTEGER PRIMARY KEY REFERENCES policy_changes(revision),
 audience TEXT NOT NULL CHECK(audience IN ('pro','manager','tutor')),
 topic TEXT NOT NULL CHECK(topic IN ('maintenance','update','privacy','support')),
 expires INTEGER NOT NULL, closed INTEGER NOT NULL DEFAULT 0 CHECK(closed IN (0,1))
) STRICT;
CREATE INDEX bulletins_open ON bulletins(audience,revision DESC) WHERE closed=0;
CREATE TABLE bulletin_reads(
 user_id TEXT NOT NULL REFERENCES users(id), revision INTEGER NOT NULL REFERENCES bulletins(revision),
 PRIMARY KEY(user_id,revision)
) STRICT;
CREATE INDEX audit_action_time ON audit(action,created_at);

-- Preserve as restrições existentes ao ampliar o conjunto aceito pelo SQLite.
ALTER TABLE license_switches RENAME TO previous_license_switches;
CREATE TABLE license_switches (
 pro_id TEXT NOT NULL REFERENCES pro_licenses(pro_id),
 feature TEXT NOT NULL CHECK(feature IN ('team','care-plan','reports','studio')),
 PRIMARY KEY(pro_id,feature)
) STRICT;
INSERT INTO license_switches(pro_id,feature) SELECT pro_id,feature FROM previous_license_switches;
DROP TABLE previous_license_switches;
