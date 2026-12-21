CREATE TABLE commercial_cases(
  id TEXT PRIMARY KEY, email TEXT NOT NULL COLLATE NOCASE CHECK(length(email) BETWEEN 3 AND 254),
  segment TEXT NOT NULL CHECK(segment IN ('pro','institution','sponsor')),
  UNIQUE(email,segment)
) STRICT;
CREATE TABLE commercial_history(
  case_id TEXT NOT NULL REFERENCES commercial_cases(id), version INTEGER NOT NULL CHECK(version>0),
  stage TEXT NOT NULL CHECK(stage IN ('lead','proposal','contract','renewal','closed')),
  amount INTEGER NOT NULL CHECK(amount BETWEEN 0 AND 999999999),
  next_date TEXT NOT NULL CHECK(date(next_date) IS next_date),
  reason TEXT CHECK(reason IN ('price','fit','timing','other')),
  admin_id TEXT NOT NULL REFERENCES admin_accounts(id),
  changed_at TEXT NOT NULL DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK((stage='closed')=(reason IS NOT NULL)),
  PRIMARY KEY(case_id,version)
) STRICT;
CREATE INDEX commercial_followup ON commercial_history(stage,next_date);
CREATE TABLE commercial_costs(
  id TEXT PRIMARY KEY, category TEXT NOT NULL CHECK(category IN ('hosting','team','marketing','other')),
  paid_on TEXT NOT NULL CHECK(date(paid_on) IS paid_on),
  amount INTEGER NOT NULL CHECK(amount BETWEEN 1 AND 999999999),
  admin_id TEXT NOT NULL REFERENCES admin_accounts(id),
  voided_by TEXT REFERENCES admin_accounts(id)
) STRICT;
CREATE INDEX commercial_period ON commercial_costs(paid_on);
