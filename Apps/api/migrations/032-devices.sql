CREATE TABLE session_devices (
  session_hash TEXT PRIMARY KEY REFERENCES auth_sessions(token_hash) ON DELETE CASCADE,
  id TEXT NOT NULL UNIQUE DEFAULT(lower(hex(randomblob(16)))),
  client TEXT CHECK(client IN ('kids','tutors','pro','institution')),
  release TEXT CHECK(length(release) BETWEEN 5 AND 24),
  trusted_until INTEGER,
  version INTEGER NOT NULL DEFAULT 1 CHECK(version>=1),
  CHECK((client IS NULL)=(release IS NULL))
) STRICT;
INSERT INTO session_devices(session_hash) SELECT token_hash FROM auth_sessions;
CREATE TRIGGER session_device_created AFTER INSERT ON auth_sessions BEGIN
  INSERT INTO session_devices(session_hash) VALUES(NEW.token_hash);
END;
CREATE INDEX session_devices_by_date ON auth_sessions(created_at DESC);
