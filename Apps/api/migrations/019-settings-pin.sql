CREATE TABLE settings_pins (
  child_id TEXT PRIMARY KEY REFERENCES children(id) ON DELETE CASCADE,
  pin_hash TEXT NOT NULL
) STRICT;
