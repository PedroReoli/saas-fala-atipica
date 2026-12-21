-- Referência secundária para distinguir, por exemplo, dois membros removidos da mesma equipe.
ALTER TABLE audit ADD COLUMN target_id TEXT;

-- Os horários de um profissional sem vínculo deixam de aparecer na agenda.
-- Liberar apenas os planejados, preservando os atendimentos iniciados e concluídos.
UPDATE appointments SET state='cancelled', version=version+1
  WHERE state='planned' AND EXISTS (
    SELECT 1 FROM links l WHERE l.child_id=appointments.child_id
      AND l.user_id=appointments.pro_id AND l.revoked_at IS NOT NULL
  );

CREATE TRIGGER cancel_unlinked_appointments AFTER UPDATE OF revoked_at ON links
WHEN OLD.revoked_at IS NULL AND NEW.revoked_at IS NOT NULL
BEGIN
  UPDATE appointments SET state='cancelled', version=version+1
    WHERE child_id=NEW.child_id AND pro_id=NEW.user_id AND state='planned';
END;
