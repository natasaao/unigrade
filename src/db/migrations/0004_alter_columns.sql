-- Migracija 0004: izmena postojecih kolona (promena tipa i podrazumevane vrednosti)
ALTER TABLE courses     ALTER COLUMN description TYPE text;
ALTER TABLE submissions ALTER COLUMN note        TYPE text;
ALTER TABLE assignments ALTER COLUMN max_points  SET DEFAULT 100;
