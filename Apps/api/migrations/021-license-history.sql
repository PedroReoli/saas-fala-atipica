-- A vigência termina por data mesmo quando nenhuma escrita ocorre naquele instante.
CREATE TABLE pro_license_events (
  id INTEGER PRIMARY KEY,
  pro_id TEXT NOT NULL REFERENCES users(id),
  recorded_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  valid_until TEXT
) STRICT;
CREATE INDEX license_timeline ON pro_license_events(pro_id,recorded_at DESC,id DESC);
INSERT INTO pro_license_events(pro_id,valid_until) SELECT pro_id,expires_at FROM pro_licenses;
CREATE TRIGGER license_created AFTER INSERT ON pro_licenses BEGIN
  INSERT INTO pro_license_events(pro_id,valid_until) VALUES (NEW.pro_id,NEW.expires_at);
END;
CREATE TRIGGER license_changed AFTER UPDATE OF status,expires_at ON pro_licenses
WHEN OLD.expires_at IS NOT NEW.expires_at BEGIN
  INSERT INTO pro_license_events(pro_id,valid_until) VALUES (NEW.pro_id,NEW.expires_at);
END;
CREATE TRIGGER license_ended AFTER DELETE ON pro_licenses BEGIN
  INSERT INTO pro_license_events(pro_id,valid_until) VALUES (OLD.pro_id,NULL);
END;
