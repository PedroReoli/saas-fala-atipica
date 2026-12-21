-- A nota clínica não compõe o plano. Cada autor mantém um objetivo corrente.
CREATE TABLE care_goals (
  child_id TEXT NOT NULL,
  pro_id TEXT NOT NULL,
  goal TEXT NOT NULL CHECK(length(trim(goal)) BETWEEN 1 AND 180),
  guidance TEXT NOT NULL CHECK(length(trim(guidance)) BETWEEN 1 AND 500),
  game TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('active','completed','paused')),
  updated_at TEXT NOT NULL,
  version INTEGER NOT NULL CHECK(version > 0),
  PRIMARY KEY(child_id,pro_id),
  FOREIGN KEY(pro_id,child_id) REFERENCES links(user_id,child_id)
) STRICT;

-- O retorno à equipe não deve republicar um objetivo automaticamente.
CREATE TRIGGER pause_unlinked_goal AFTER UPDATE OF revoked_at ON links
WHEN OLD.revoked_at IS NULL AND NEW.revoked_at IS NOT NULL
BEGIN
  UPDATE care_goals SET status='paused', version=version+1,
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
    WHERE child_id=NEW.child_id AND pro_id=NEW.user_id;
END;
