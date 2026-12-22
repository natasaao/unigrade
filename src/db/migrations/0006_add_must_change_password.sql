-- Migracija 0006: obavezna promena lozinke pri prvoj prijavi (ALTER TABLE ... ADD COLUMN)
ALTER TABLE users ADD COLUMN must_change_password boolean NOT NULL DEFAULT true;
