-- Atendimento: agenda, notas privadas, relatórios e mensagens entre pessoas vinculadas.
-- A API aplica os papéis por operação dentro de transação de escrita imediata.
-- Revogar o vínculo encerra compartilhamentos, inclusive após novo vínculo.
CREATE TABLE appointments (
  id TEXT PRIMARY KEY,
  child_id TEXT NOT NULL,
  pro_id TEXT NOT NULL,
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL CHECK (ends_at > starts_at),
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes BETWEEN 5 AND 240),
  state TEXT NOT NULL DEFAULT 'planned' CHECK (state IN ('planned','started','finished','cancelled')),
  confirmed_by TEXT,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version > 0),
  FOREIGN KEY (pro_id, child_id) REFERENCES links(user_id, child_id),
  FOREIGN KEY (confirmed_by, child_id) REFERENCES links(user_id, child_id)
) STRICT;
CREATE INDEX appointments_pro_time ON appointments(pro_id, starts_at);
CREATE INDEX appointments_child_time ON appointments(child_id, starts_at);

CREATE TABLE clinical_notes (
  appointment_id TEXT NOT NULL REFERENCES appointments(id),
  version INTEGER NOT NULL CHECK (version > 0),
  text TEXT NOT NULL CHECK (length(text) BETWEEN 1 AND 8000),
  reason TEXT CHECK (length(reason) BETWEEN 1 AND 300),
  author_id TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL,
  PRIMARY KEY (appointment_id, version),
  CHECK (version = 1 OR reason IS NOT NULL)
) STRICT;

CREATE TABLE clinical_reports (
  id TEXT PRIMARY KEY,
  appointment_id TEXT NOT NULL UNIQUE REFERENCES appointments(id),
  tutor_id TEXT REFERENCES users(id),
  version INTEGER NOT NULL DEFAULT 1 CHECK (version > 0),
  updated_at TEXT NOT NULL
) STRICT;
CREATE INDEX reports_recipient ON clinical_reports(tutor_id, updated_at DESC);

CREATE TABLE report_revisions (
  report_id TEXT NOT NULL REFERENCES clinical_reports(id),
  version INTEGER NOT NULL CHECK (version > 0),
  summary TEXT NOT NULL CHECK (length(summary) BETWEEN 1 AND 4000),
  guidance TEXT CHECK (length(guidance) BETWEEN 1 AND 2000),
  reason TEXT CHECK (length(reason) BETWEEN 1 AND 300),
  author_id TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL,
  PRIMARY KEY (report_id, version),
  CHECK (version = 1 OR reason IS NOT NULL)
) STRICT;

CREATE TABLE family_messages (
  id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL,
  child_id TEXT NOT NULL,
  sender_id TEXT NOT NULL,
  recipient_id TEXT NOT NULL CHECK (sender_id <> recipient_id),
  text TEXT NOT NULL CHECK (length(text) BETWEEN 1 AND 2000),
  created_at TEXT NOT NULL,
  closed INTEGER NOT NULL DEFAULT 0 CHECK (closed IN (0,1)),
  UNIQUE (sender_id, request_id),
  FOREIGN KEY (sender_id, child_id) REFERENCES links(user_id, child_id),
  FOREIGN KEY (recipient_id, child_id) REFERENCES links(user_id, child_id)
) STRICT;
CREATE INDEX messages_child_time ON family_messages(child_id, created_at DESC);

CREATE TRIGGER close_clinical_access AFTER UPDATE OF revoked_at ON links
WHEN NEW.revoked_at IS NOT NULL AND OLD.revoked_at IS NULL
BEGIN
  UPDATE clinical_reports SET tutor_id = NULL, version = version + 1,
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
    WHERE tutor_id IS NOT NULL AND appointment_id IN (
      SELECT id FROM appointments WHERE child_id = NEW.child_id
        AND (pro_id = NEW.user_id OR clinical_reports.tutor_id = NEW.user_id)
    );
  UPDATE family_messages SET closed = 1
    WHERE child_id = NEW.child_id AND NEW.user_id IN (sender_id, recipient_id);
END;
