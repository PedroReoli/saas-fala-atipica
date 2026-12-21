CREATE TABLE org_facility_config (
  org_id TEXT PRIMARY KEY REFERENCES orgs(id),
  brand TEXT NOT NULL CHECK(length(trim(brand)) BETWEEN 1 AND 80),
  theme TEXT NOT NULL CHECK(theme IN ('blue','green','violet')),
  managers INTEGER NOT NULL CHECK(managers IN (0,1)),
  version INTEGER NOT NULL CHECK(version>0)
) STRICT;

CREATE TABLE org_resources (
  org_id TEXT NOT NULL REFERENCES orgs(id),
  id TEXT NOT NULL,
  unit_id TEXT,
  name TEXT NOT NULL COLLATE NOCASE CHECK(length(trim(name)) BETWEEN 1 AND 80),
  kind TEXT NOT NULL CHECK(kind IN ('room','equipment')),
  capacity INTEGER NOT NULL CHECK(capacity BETWEEN 1 AND 10000),
  FOREIGN KEY(org_id,unit_id) REFERENCES org_units(org_id,id),
  PRIMARY KEY(org_id,id),
  UNIQUE(org_id,name)
) STRICT;

CREATE TABLE org_bookings (
  org_id TEXT NOT NULL,
  id TEXT NOT NULL,
  resource_id TEXT NOT NULL,
  author TEXT NOT NULL,
  day TEXT NOT NULL CHECK(date(day) IS day),
  start_min INTEGER NOT NULL CHECK(start_min>=0),
  end_min INTEGER NOT NULL CHECK(end_min<=1440 AND end_min-start_min>=15),
  seats INTEGER NOT NULL CHECK(seats BETWEEN 1 AND 10000),
  cancelled TEXT,
  PRIMARY KEY(org_id,id),
  FOREIGN KEY(org_id,resource_id) REFERENCES org_resources(org_id,id),
  FOREIGN KEY(org_id,author) REFERENCES org_members(org_id,user_id)
) STRICT;
CREATE INDEX resource_availability ON org_bookings(org_id,resource_id,day,start_min) WHERE cancelled IS NULL;
