CREATE TABLE appointment_absences(
 appointment_id TEXT PRIMARY KEY REFERENCES appointments(id),
 marked_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
) STRICT;
CREATE TABLE waiting_patients(
 pro_id TEXT NOT NULL,
 child_id TEXT NOT NULL,
 waiting_since TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 PRIMARY KEY(pro_id,child_id),
 FOREIGN KEY(pro_id,child_id) REFERENCES links(user_id,child_id)
) STRICT;
CREATE TRIGGER remove_waiting_patient AFTER UPDATE OF revoked_at ON links WHEN NEW.revoked_at IS NOT NULL
BEGIN
 DELETE FROM waiting_patients WHERE child_id=NEW.child_id AND pro_id=NEW.user_id;
END;
