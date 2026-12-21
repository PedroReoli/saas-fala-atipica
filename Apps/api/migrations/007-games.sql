ALTER TABLE attempts RENAME TO attempts_legacy;
CREATE TABLE attempts (
  id TEXT PRIMARY KEY,
  child_id TEXT NOT NULL REFERENCES children(id),
  actor_id TEXT NOT NULL REFERENCES users(id),
  request_id TEXT NOT NULL,
  game TEXT NOT NULL CHECK (game IN ('igual-diferente','cena-certa','adivinha','palavras','memoria-auditiva','monte-a-frase',
    'trilha-das-silabas','casa-das-rimas','cesto-das-coisas','antes-e-depois','mapa-dos-bichos')),
  category TEXT NOT NULL,
  level INTEGER NOT NULL CHECK (level BETWEEN 1 AND 100),
  correct INTEGER NOT NULL CHECK (correct BETWEEN 0 AND 100),
  wrong INTEGER NOT NULL CHECK (wrong BETWEEN 0 AND 100),
  seconds INTEGER NOT NULL CHECK (seconds BETWEEN 0 AND 86400),
  played_at TEXT NOT NULL,
  CHECK (correct + wrong BETWEEN 1 AND 100),
  UNIQUE (child_id, request_id)
) STRICT;
INSERT INTO attempts SELECT * FROM attempts_legacy;
DROP TABLE attempts_legacy;
CREATE INDEX attempts_by_child ON attempts(child_id,played_at DESC,id DESC);
