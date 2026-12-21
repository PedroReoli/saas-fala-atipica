CREATE TABLE studio_tasks(
 id TEXT PRIMARY KEY,
 child_id TEXT NOT NULL REFERENCES children(id),
 pro_id TEXT NOT NULL REFERENCES users(id),
 config TEXT NOT NULL CHECK(json_valid(config)),
 expires_at TEXT NOT NULL,
 stopped INTEGER NOT NULL DEFAULT 0 CHECK(stopped IN (0,1)),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
) STRICT;
CREATE INDEX studio_author ON studio_tasks(child_id,pro_id,created_at DESC);
CREATE TABLE studio_answers(
 id TEXT PRIMARY KEY,
 task_id TEXT NOT NULL REFERENCES studio_tasks(id),
 kid_id TEXT NOT NULL REFERENCES users(id),
 choice TEXT NOT NULL,
 correct INTEGER NOT NULL CHECK(correct IN (0,1)),
 answered_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
) STRICT;
CREATE INDEX studio_result ON studio_answers(task_id);
CREATE TRIGGER stop_studio AFTER UPDATE OF revoked_at ON links WHEN NEW.revoked_at IS NOT NULL
BEGIN
 UPDATE studio_tasks SET stopped=1 WHERE child_id=NEW.child_id AND pro_id=NEW.user_id;
END;
