CREATE TABLE pro_plans (
  pro_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  label TEXT NOT NULL CHECK(length(label) BETWEEN 2 AND 50),
  child_limit INTEGER NOT NULL CHECK(child_limit BETWEEN 1 AND 10000),
  kind TEXT NOT NULL CHECK(kind IN ('standard','trial','coupon')),
  coupon TEXT,
  discount_cents INTEGER NOT NULL CHECK(discount_cents BETWEEN 0 AND 999999999),
  CHECK((kind='coupon' AND coupon IS NOT NULL AND length(coupon) BETWEEN 3 AND 32 AND discount_cents>0)
    OR (kind!='coupon' AND coupon IS NULL AND discount_cents=0)),
  PRIMARY KEY(pro_id,version),
  FOREIGN KEY(pro_id,version) REFERENCES pro_terms(pro_id,version),
  UNIQUE(pro_id,coupon)
) STRICT;
CREATE UNIQUE INDEX pro_single_trial ON pro_plans(pro_id) WHERE kind='trial';
CREATE INDEX active_pro_links ON links(user_id) WHERE revoked_at IS NULL;
