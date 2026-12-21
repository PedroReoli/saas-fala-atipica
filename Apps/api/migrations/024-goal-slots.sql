DROP TRIGGER pause_unlinked_goal;
ALTER TABLE care_goals RENAME TO original_goals;
CREATE TABLE care_goals (
  child_id TEXT NOT NULL,
  pro_id TEXT NOT NULL,
  goal TEXT NOT NULL CHECK(length(trim(goal)) BETWEEN 1 AND 180),
  guidance TEXT NOT NULL CHECK(length(trim(guidance)) BETWEEN 1 AND 500),
  game TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('active','completed','paused')),
  updated_at TEXT NOT NULL,
  version INTEGER NOT NULL CHECK(version > 0),
  slot INTEGER NOT NULL CHECK(slot BETWEEN 1 AND 5),
  PRIMARY KEY(child_id,pro_id,slot),
  FOREIGN KEY(pro_id,child_id) REFERENCES links(user_id,child_id)
) STRICT;

INSERT INTO care_goals(child_id,pro_id,goal,guidance,game,status,updated_at,version,slot)
SELECT child_id,pro_id,goal,guidance,game,status,updated_at,version,1 FROM original_goals;
DROP TABLE original_goals;

CREATE TABLE goal_history (
  child_id TEXT NOT NULL,
  pro_id TEXT NOT NULL,
  slot INTEGER NOT NULL,
  version INTEGER NOT NULL,
  goal TEXT NOT NULL,
  guidance TEXT NOT NULL,
  game TEXT NOT NULL,
  status TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY(child_id,pro_id,slot,version),
  FOREIGN KEY(child_id,pro_id,slot) REFERENCES care_goals(child_id,pro_id,slot) ON DELETE CASCADE
) STRICT;

CREATE TRIGGER record_previous_goal AFTER UPDATE ON care_goals
BEGIN
  INSERT INTO goal_history VALUES(OLD.child_id,OLD.pro_id,OLD.slot,OLD.version,OLD.goal,
    OLD.guidance,OLD.game,OLD.status,OLD.updated_at);
  DELETE FROM goal_history WHERE child_id=OLD.child_id AND pro_id=OLD.pro_id
    AND slot=OLD.slot AND version<=OLD.version-20;
END;

-- O retorno à equipe não deve republicar um objetivo automaticamente.
CREATE TRIGGER pause_unlinked_goal AFTER UPDATE OF revoked_at ON links
WHEN OLD.revoked_at IS NULL AND NEW.revoked_at IS NOT NULL
BEGIN
  UPDATE care_goals SET status='paused', version=version+1,
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
    WHERE child_id=NEW.child_id AND pro_id=NEW.user_id;
END;
