CREATE TABLE unit_plans (
 org_id TEXT NOT NULL, unit_id TEXT NOT NULL, month TEXT NOT NULL,
 slots INTEGER NOT NULL CHECK(slots BETWEEN 0 AND 1000000),
 scheduled INTEGER NOT NULL CHECK(scheduled BETWEEN 0 AND 1000000),
 missed INTEGER NOT NULL CHECK(missed BETWEEN 0 AND scheduled),
 revision INTEGER NOT NULL CHECK(revision>0),
 PRIMARY KEY(org_id,unit_id,month),
 FOREIGN KEY(org_id,unit_id) REFERENCES org_units(org_id,id)
) STRICT;
CREATE TABLE organization_forms (
 org_id TEXT NOT NULL REFERENCES orgs(id), kind TEXT NOT NULL CHECK(kind IN ('capacity','attendance')),
 title TEXT NOT NULL, footer TEXT NOT NULL, revision INTEGER NOT NULL CHECK(revision>0),
 PRIMARY KEY(org_id,kind)
) STRICT;
CREATE INDEX resources_by_unit ON org_resources(org_id,unit_id,id);
