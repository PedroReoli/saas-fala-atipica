-- Cada consulta congela somente faixas publicáveis ou a supressão integral.
CREATE TABLE org_collective_snapshots (
  org_id TEXT NOT NULL REFERENCES orgs(id),
  month TEXT NOT NULL CHECK (month GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]' AND substr(month,6) BETWEEN '01' AND '12'),
  population TEXT,
  participation TEXT,
  PRIMARY KEY (org_id, month),
  CHECK ((population IS NULL) = (participation IS NULL)),
  CHECK (population IN ('10–19', '20–49', '50–99', '100 ou mais')),
  CHECK (participation IN ('Menos de 25%', '25% a menos de 50%', '50% a menos de 75%', '75% ou mais'))
) STRICT;
