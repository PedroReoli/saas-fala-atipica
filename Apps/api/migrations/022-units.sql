CREATE TABLE org_units (
  org_id TEXT NOT NULL REFERENCES orgs(id),
  id TEXT NOT NULL,
  name TEXT NOT NULL COLLATE NOCASE CHECK(length(trim(name)) BETWEEN 1 AND 120),
  capacity INTEGER NOT NULL CHECK(capacity BETWEEN 1 AND 10000),
  revision INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY(org_id,id),
  UNIQUE(org_id,name)
) STRICT;

CREATE TABLE unit_staff (
  org_id TEXT NOT NULL,
  unit_id TEXT NOT NULL,
  member_id TEXT NOT NULL,
  PRIMARY KEY(org_id,member_id),
  FOREIGN KEY(org_id,unit_id) REFERENCES org_units(org_id,id),
  FOREIGN KEY(org_id,member_id) REFERENCES org_members(org_id,user_id)
) STRICT;
CREATE INDEX unit_staff_total ON unit_staff(org_id,unit_id);

CREATE TABLE unit_groups (
  org_id TEXT NOT NULL,
  unit_id TEXT NOT NULL,
  member_id TEXT NOT NULL,
  PRIMARY KEY(org_id,member_id),
  FOREIGN KEY(org_id,unit_id) REFERENCES org_units(org_id,id),
  FOREIGN KEY(org_id,member_id) REFERENCES org_groups(org_id,id)
) STRICT;
CREATE INDEX unit_groups_total ON unit_groups(org_id,unit_id);

CREATE TRIGGER clear_unit_on_departure AFTER UPDATE ON org_members
WHEN NEW.revoked_at IS NOT NULL OR NEW.role <> 'pro'
BEGIN
  DELETE FROM unit_staff WHERE org_id=NEW.org_id AND member_id=NEW.user_id;
END;
CREATE TRIGGER clear_closed_group AFTER UPDATE ON org_groups
WHEN NEW.archived_at IS NOT NULL
BEGIN
  DELETE FROM unit_groups WHERE org_id=NEW.org_id AND member_id=NEW.id;
END;
