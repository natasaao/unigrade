-- Migracija 0003: dodavanje kolona (ALTER TABLE ... ADD COLUMN)
ALTER TABLE users   ADD COLUMN index_number varchar(20);
ALTER TABLE courses ADD COLUMN semester     varchar(20);
