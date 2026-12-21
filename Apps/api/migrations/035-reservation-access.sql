CREATE TABLE reservation_access (
  org_id TEXT NOT NULL,
  manager_id TEXT NOT NULL,
  scope TEXT NOT NULL CHECK(scope IN ('default','read','org','unit')),
  unit_id TEXT,
  revision INTEGER NOT NULL CHECK(revision>0),
  PRIMARY KEY(org_id,manager_id),
  FOREIGN KEY(org_id,manager_id) REFERENCES org_members(org_id,user_id),
  FOREIGN KEY(org_id,unit_id) REFERENCES org_units(org_id,id),
  CHECK((scope='unit')=(unit_id IS NOT NULL))
) STRICT;

CREATE TRIGGER reservation_access_closed AFTER UPDATE OF revoked_at,role ON org_members
WHEN OLD.role='manager' AND (NEW.revoked_at IS NOT NULL OR NEW.role<>'manager') BEGIN
  INSERT INTO reservation_access(org_id,manager_id,scope,revision) VALUES(NEW.org_id,NEW.user_id,'read',1)
  ON CONFLICT(org_id,manager_id) DO UPDATE SET scope='read',unit_id=NULL,revision=revision+1;
END;
CREATE TRIGGER reservation_access_blocked AFTER INSERT ON blocked_accounts BEGIN
  INSERT INTO reservation_access(org_id,manager_id,scope,revision)
  SELECT org_id,user_id,'read',1 FROM org_members WHERE user_id=NEW.user_id AND role='manager'
  ON CONFLICT(org_id,manager_id) DO UPDATE SET scope='read',unit_id=NULL,revision=revision+1;
END;
