-- Uma decisão pendente por equipe. O código só existe em claro na resposta de emissão.
CREATE TABLE care_transfers (
  child_id TEXT PRIMARY KEY,
  creator TEXT NOT NULL,
  recipient TEXT NOT NULL REFERENCES users(id),
  outgoing TEXT,
  digest TEXT NOT NULL UNIQUE CHECK(length(digest)=64),
  expires INTEGER NOT NULL,
  request_id TEXT NOT NULL UNIQUE,
  CHECK(outgoing IS NULL OR outgoing <> recipient),
  FOREIGN KEY(creator, child_id) REFERENCES links(user_id, child_id),
  FOREIGN KEY(outgoing, child_id) REFERENCES links(user_id, child_id)
) STRICT;

-- Nenhuma autorização sobrevive à mudança de composição que a fundamentou.
CREATE TRIGGER invalidate_transfer_on_entry AFTER INSERT ON links
BEGIN
  DELETE FROM care_transfers WHERE child_id=NEW.child_id;
END;
CREATE TRIGGER invalidate_transfer_on_change AFTER UPDATE OF revoked_at ON links
WHEN OLD.revoked_at IS NOT NEW.revoked_at
BEGIN
  DELETE FROM care_transfers WHERE child_id=NEW.child_id;
END;
