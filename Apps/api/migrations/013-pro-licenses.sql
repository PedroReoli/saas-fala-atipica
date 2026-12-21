-- Recusar o legado incompatível sem escolher unilateralmente quem deve sair.
CREATE TABLE pro_team_preflight (size INTEGER CHECK(size<=5)) STRICT;
INSERT INTO pro_team_preflight
  SELECT count(*) FROM links l JOIN users u ON u.id=l.user_id
  WHERE l.revoked_at IS NULL AND u.role='pro' GROUP BY l.child_id;
DROP TABLE pro_team_preflight;

-- Um vínculo preexistente não equivale a uma licença aprovada.
CREATE TABLE pro_licenses (
  pro_id TEXT PRIMARY KEY REFERENCES users(id),
  status TEXT NOT NULL CHECK(status IN ('pending','active','suspended')),
  expires_at TEXT,
  version INTEGER NOT NULL CHECK(version>0),
  CHECK((status='active' AND expires_at IS NOT NULL AND
    strftime('%Y-%m-%dT%H:%M:%fZ',expires_at) IS expires_at)
    OR (status<>'active' AND expires_at IS NULL))
) STRICT;

CREATE VIEW licensed_pros AS
  SELECT p.pro_id FROM pro_licenses p JOIN users u ON u.id=p.pro_id
  WHERE u.role='pro' AND p.status='active'
    AND p.expires_at>strftime('%Y-%m-%dT%H:%M:%fZ','now')
    AND NOT EXISTS (SELECT 1 FROM blocked_accounts b WHERE b.user_id=u.id);

CREATE VIEW care_links AS
  SELECT l.* FROM links l JOIN users u ON u.id=l.user_id
  WHERE l.revoked_at IS NULL
    AND NOT EXISTS (SELECT 1 FROM blocked_accounts b WHERE b.user_id=u.id)
    AND (u.role IN ('pro','tutor') OR (u.role='kid' AND EXISTS (
      SELECT 1 FROM links t JOIN users a ON a.id=t.user_id
      WHERE t.child_id=l.child_id AND t.revoked_at IS NULL AND a.role='tutor'
        AND NOT EXISTS (SELECT 1 FROM blocked_accounts b WHERE b.user_id=a.id)
    )))
    AND EXISTS (
      SELECT 1 FROM links p JOIN licensed_pros v ON v.pro_id=p.user_id
      WHERE p.child_id=l.child_id AND p.revoked_at IS NULL
        AND (u.role<>'pro' OR p.user_id=l.user_id)
    );
