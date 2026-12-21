CREATE TABLE operating_policy (
 id INTEGER PRIMARY KEY CHECK(id=1),
 revision INTEGER NOT NULL CHECK(revision>=0),
 starts_at INTEGER, ends_at INTEGER,
 retention_days INTEGER CHECK(retention_days BETWEEN 1 AND 36500),
 CHECK((starts_at IS NULL AND ends_at IS NULL) OR
       (starts_at IS NOT NULL AND ends_at IS NOT NULL AND ends_at>starts_at))
) STRICT;
INSERT INTO operating_policy VALUES(1,0,NULL,NULL,NULL);

CREATE TABLE incidents (
 id TEXT PRIMARY KEY,
 category TEXT NOT NULL CHECK(category IN ('privacy','availability','access','backup','integrity')),
 severity TEXT NOT NULL CHECK(severity IN ('warning','critical')),
 opened_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 closed_at TEXT,
 correlation TEXT
) STRICT;
CREATE INDEX incident_time ON incidents(closed_at, opened_at DESC);

CREATE TABLE license_switches (
 pro_id TEXT NOT NULL REFERENCES pro_licenses(pro_id),
 feature TEXT NOT NULL CHECK(feature IN ('team','care-plan','reports')),
 PRIMARY KEY(pro_id,feature)
) STRICT;

-- A versão só existe para confirmações realizadas depois desta migração.
ALTER TABLE team_channels ADD COLUMN terms_version TEXT;
CREATE TABLE team_notices (
 version TEXT PRIMARY KEY, notice TEXT NOT NULL
) STRICT;
INSERT INTO team_notices VALUES('1','Autorizo esta dupla a trocar mensagens para coordenar o cuidado desta criança. Só os dois profissionais leem a conversa pelo aplicativo. Posso encerrar o acesso a qualquer momento. O encerramento não apaga o histórico armazenado.');
CREATE TRIGGER immutable_notice BEFORE UPDATE ON team_notices BEGIN SELECT RAISE(ABORT,'immutable'); END;
CREATE TRIGGER preserve_notice BEFORE DELETE ON team_notices BEGIN SELECT RAISE(ABORT,'immutable'); END;
CREATE TRIGGER preserve_version BEFORE UPDATE OF terms_version ON team_channels BEGIN SELECT RAISE(ABORT,'immutable'); END;
