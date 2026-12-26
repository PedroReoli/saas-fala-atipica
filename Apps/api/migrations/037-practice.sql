CREATE TABLE practice_levels (
 child_id TEXT PRIMARY KEY REFERENCES children(id),
 author TEXT NOT NULL REFERENCES users(id),
 min_level INTEGER NOT NULL CHECK(min_level BETWEEN 1 AND 3),
 max_level INTEGER NOT NULL CHECK(max_level BETWEEN min_level AND 3),
 adaptive INTEGER NOT NULL CHECK(adaptive IN (0,1)),
 revision TEXT NOT NULL
) STRICT;

CREATE TRIGGER practice_unlink AFTER UPDATE OF revoked_at ON links WHEN NEW.revoked_at IS NOT NULL BEGIN
 DELETE FROM practice_levels WHERE child_id=NEW.child_id AND author=NEW.user_id;
END;
CREATE TRIGGER practice_block AFTER INSERT ON blocked_accounts BEGIN
 DELETE FROM practice_levels WHERE author=NEW.user_id;
END;

-- Os registros da dupla usam a retenção e a revogação das mensagens.
CREATE TABLE practice_labels (
 seq INTEGER PRIMARY KEY REFERENCES team_messages(seq) ON DELETE CASCADE,
 channel_id TEXT NOT NULL REFERENCES team_channels(id),
 kind TEXT NOT NULL CHECK(kind IN ('meeting','activity','plan'))
) STRICT;
CREATE INDEX practice_category ON practice_labels(channel_id,kind,seq DESC);
CREATE INDEX skill_months ON skill_observations(child_id,pro_id,slot,goal_version,skill,horizon,observed_at);
