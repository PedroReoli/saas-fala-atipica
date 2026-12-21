-- Preservar os eventos existentes também diante de INSERT OR REPLACE.
CREATE TRIGGER audit_no_update BEFORE UPDATE ON audit
BEGIN
  SELECT RAISE(ABORT,'audit append-only');
END;
CREATE TRIGGER audit_no_delete BEFORE DELETE ON audit
BEGIN
  SELECT RAISE(ABORT,'audit append-only');
END;
CREATE TRIGGER audit_no_replace BEFORE INSERT ON audit
WHEN EXISTS (SELECT 1 FROM audit WHERE id=NEW.id)
BEGIN
  SELECT RAISE(ABORT,'audit append-only');
END;

-- Bases 008/009 com administração podem ser cópias restauradas sem o histórico recente de trocas.
CREATE TABLE google_recovery (
  id INTEGER PRIMARY KEY CHECK (id=1),
  invalid_through INTEGER NOT NULL
) STRICT;
INSERT INTO google_recovery VALUES (1,CASE WHEN EXISTS(SELECT 1 FROM admin_accounts)
  THEN unixepoch() ELSE 0 END);
