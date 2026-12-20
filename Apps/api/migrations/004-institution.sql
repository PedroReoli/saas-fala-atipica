CREATE TABLE orgs (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120)
) STRICT;

CREATE TABLE org_members (
  org_id TEXT NOT NULL REFERENCES orgs(id),
  user_id TEXT NOT NULL REFERENCES users(id),
  role TEXT NOT NULL CHECK (role IN ('owner', 'manager', 'pro')),
  revoked_at TEXT,
  PRIMARY KEY (org_id, user_id),
  CHECK (role <> 'owner' OR revoked_at IS NULL)
) STRICT;
CREATE UNIQUE INDEX org_owner ON org_members(org_id) WHERE role = 'owner';
CREATE INDEX active_orgs_by_user ON org_members(user_id, org_id) WHERE revoked_at IS NULL;

CREATE TABLE org_groups (
  org_id TEXT NOT NULL REFERENCES orgs(id),
  id TEXT NOT NULL,
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  kind TEXT NOT NULL CHECK (kind IN ('group', 'class')),
  archived_at TEXT,
  PRIMARY KEY (org_id, id)
) STRICT;
CREATE UNIQUE INDEX active_org_group_name ON org_groups(org_id, name COLLATE NOCASE)
  WHERE archived_at IS NULL;

-- Preservar matrículas encerradas e impedir duas matrículas simultâneas na mesma organização.
CREATE TABLE org_enrollments (
  org_id TEXT NOT NULL,
  group_id TEXT NOT NULL,
  child_id TEXT NOT NULL,
  tutor_id TEXT NOT NULL,
  joined_at TEXT NOT NULL,
  revoked_at TEXT,
  FOREIGN KEY (org_id, group_id) REFERENCES org_groups(org_id, id),
  FOREIGN KEY (tutor_id, child_id) REFERENCES links(user_id, child_id)
) STRICT;
CREATE UNIQUE INDEX one_active_enrollment ON org_enrollments(org_id, child_id) WHERE revoked_at IS NULL;
CREATE INDEX enrollment_by_tutor ON org_enrollments(tutor_id, child_id) WHERE revoked_at IS NULL;
CREATE INDEX enrollment_by_group ON org_enrollments(org_id, group_id, joined_at);

CREATE TABLE org_invitations (
  digest TEXT PRIMARY KEY CHECK (length(digest) = 64),
  org_id TEXT NOT NULL,
  creator TEXT NOT NULL,
  recipient TEXT NOT NULL REFERENCES users(id),
  role TEXT NOT NULL CHECK (role IN ('manager', 'pro', 'tutor')),
  group_id TEXT,
  expires_at TEXT NOT NULL,
  accepted_at TEXT,
  revoked_at TEXT,
  FOREIGN KEY (org_id, creator) REFERENCES org_members(org_id, user_id),
  FOREIGN KEY (org_id, group_id) REFERENCES org_groups(org_id, id),
  CHECK ((role = 'tutor') = (group_id IS NOT NULL)),
  CHECK (creator <> recipient),
  CHECK (accepted_at IS NULL OR revoked_at IS NULL)
) STRICT;
CREATE INDEX pending_org_invitations ON org_invitations(org_id, recipient)
  WHERE accepted_at IS NULL AND revoked_at IS NULL;

CREATE TRIGGER close_group_enrollments AFTER UPDATE OF archived_at ON org_groups
WHEN OLD.archived_at IS NULL AND NEW.archived_at IS NOT NULL
BEGIN
  UPDATE org_enrollments SET revoked_at = NEW.archived_at
    WHERE org_id = NEW.org_id AND group_id = NEW.id AND revoked_at IS NULL;
  UPDATE org_invitations SET revoked_at = NEW.archived_at
    WHERE org_id = NEW.org_id AND group_id = NEW.id AND accepted_at IS NULL AND revoked_at IS NULL;
END;

CREATE TRIGGER close_member_invitations AFTER UPDATE OF revoked_at ON org_members
WHEN OLD.revoked_at IS NULL AND NEW.revoked_at IS NOT NULL
BEGIN
  UPDATE org_invitations SET revoked_at = NEW.revoked_at
    WHERE org_id = NEW.org_id AND (creator = NEW.user_id OR recipient = NEW.user_id)
      AND accepted_at IS NULL AND revoked_at IS NULL;
END;

CREATE TRIGGER close_tutor_enrollments AFTER UPDATE OF revoked_at ON links
WHEN OLD.revoked_at IS NULL AND NEW.revoked_at IS NOT NULL
BEGIN
  UPDATE org_enrollments SET revoked_at = coalesce(
      strftime('%Y-%m-%dT%H:%M:%fZ',NEW.revoked_at), strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    WHERE child_id = NEW.child_id AND tutor_id = NEW.user_id AND revoked_at IS NULL;
END;
