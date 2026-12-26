CREATE TABLE beta_members (
  id INTEGER PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE REFERENCES users(id),
  state TEXT NOT NULL CHECK (state IN ('invited','active','declined','suspended')),
  revision INTEGER NOT NULL CHECK (revision > 0),
  updated TEXT NOT NULL
) STRICT;

CREATE TABLE beta_feedback (
  id INTEGER PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES beta_members(id),
  request_id TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK (revision > 0),
  category TEXT NOT NULL CHECK (category IN ('navigation','performance','content','accessibility','other')),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','reviewing','resolved')),
  created TEXT NOT NULL,
  UNIQUE(member_id,request_id)
) STRICT;
CREATE INDEX beta_history ON beta_feedback(member_id,id DESC);
CREATE INDEX beta_recent ON beta_feedback(member_id,created);
CREATE INDEX beta_queue ON beta_feedback(status,id DESC);
