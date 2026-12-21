CREATE TABLE skill_observations(
 id TEXT PRIMARY KEY,
 child_id TEXT NOT NULL,
 pro_id TEXT NOT NULL,
 slot INTEGER NOT NULL,
 goal_version INTEGER NOT NULL CHECK(goal_version>0),
 skill TEXT NOT NULL CHECK(length(trim(skill)) BETWEEN 1 AND 80),
 horizon TEXT NOT NULL CHECK(horizon IN ('short','medium','long')),
 opportunities INTEGER NOT NULL CHECK(opportunities BETWEEN 1 AND 1000),
 occurrences INTEGER NOT NULL CHECK(occurrences BETWEEN 0 AND opportunities),
 observed_at TEXT NOT NULL DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 FOREIGN KEY(child_id,pro_id,slot) REFERENCES care_goals(child_id,pro_id,slot)
) STRICT;
CREATE INDEX skill_timeline ON skill_observations(child_id,pro_id,slot,observed_at DESC,id DESC);
