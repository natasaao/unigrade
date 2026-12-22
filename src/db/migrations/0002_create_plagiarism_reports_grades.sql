-- Migracija 0002: izvestaji o plagijarizmu i ocene (1:1 veza sa radom, jsonb kolone)
CREATE TABLE plagiarism_reports (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id     uuid NOT NULL UNIQUE REFERENCES submissions(id) ON DELETE CASCADE,
  score             real NOT NULL,
  provider          varchar(50) NOT NULL,
  word_count        integer NOT NULL DEFAULT 0,
  sources           jsonb NOT NULL DEFAULT '[]'::jsonb,
  internal_matches  jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at        timestamp NOT NULL DEFAULT now()
);

CREATE TABLE grades (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id  uuid NOT NULL UNIQUE REFERENCES submissions(id) ON DELETE CASCADE,
  points         integer NOT NULL,
  comment        text,
  graded_by      uuid REFERENCES users(id) ON DELETE SET NULL,
  graded_at      timestamp NOT NULL DEFAULT now()
);
