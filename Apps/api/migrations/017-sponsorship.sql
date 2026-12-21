-- Somente entregas de projeto. Nenhuma chave para criança, grupo ou prontuário.
CREATE TABLE sponsor_reports (
  id TEXT PRIMARY KEY,
  recipient TEXT NOT NULL REFERENCES users(id),
  project TEXT NOT NULL CHECK(project IN ('accessibility','training','pilot')),
  period TEXT NOT NULL CHECK(period GLOB '20[0-9][0-9]-T[1-4]'),
  materials INTEGER NOT NULL CHECK(materials BETWEEN 0 AND 100000),
  workshops INTEGER NOT NULL CHECK(workshops BETWEEN 0 AND 100000),
  published INTEGER NOT NULL DEFAULT 1 CHECK(published IN (0,1)),
  version INTEGER NOT NULL DEFAULT 1 CHECK(version>0),
  UNIQUE(recipient,project,period)
) STRICT;
CREATE INDEX sponsor_delivery ON sponsor_reports(recipient,published,period DESC,id);
CREATE INDEX audit_correlation ON audit(request_id,id DESC);
CREATE INDEX audit_time ON audit(created_at);
CREATE INDEX audit_personal ON audit(actor_id,id DESC);
