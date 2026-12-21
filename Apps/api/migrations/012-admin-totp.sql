-- A chave permanece no gerenciador de segredos, separada do banco e dos backups.
ALTER TABLE admin_accounts ADD COLUMN totp_digest TEXT;
ALTER TABLE admin_accounts ADD COLUMN totp_step INTEGER NOT NULL DEFAULT -1;
