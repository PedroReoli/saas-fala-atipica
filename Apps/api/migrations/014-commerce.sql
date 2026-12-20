-- Nenhuma decisão anterior comprova a conferência da habilitação.
UPDATE pro_licenses SET status='suspended',expires_at=NULL,version=version+1 WHERE status='active';

CREATE TABLE pro_terms (
  pro_id TEXT NOT NULL REFERENCES users(id),
  version INTEGER NOT NULL CHECK(version>0),
  verification TEXT NOT NULL CHECK(verification IN ('registry','education')),
  reviewer TEXT NOT NULL REFERENCES admin_accounts(id),
  checked_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  monthly_cents INTEGER NOT NULL CHECK(monthly_cents BETWEEN 0 AND 999999999),
  expires_at TEXT NOT NULL,
  PRIMARY KEY(pro_id,version)
) STRICT;

CREATE TABLE pro_invoices (
  id TEXT PRIMARY KEY,
  pro_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  due TEXT NOT NULL CHECK(date(due) IS due),
  issued_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  state TEXT NOT NULL DEFAULT 'open' CHECK(state IN ('open','paid','void')),
  closed_at TEXT,
  CHECK((state='open')=(closed_at IS NULL)),
  FOREIGN KEY(pro_id,version) REFERENCES pro_terms(pro_id,version)
) STRICT;
CREATE UNIQUE INDEX pro_invoice_month ON pro_invoices(pro_id,substr(due,1,7)) WHERE state!='void';
CREATE INDEX pro_invoice_list ON pro_invoices(pro_id,due DESC,id DESC);
