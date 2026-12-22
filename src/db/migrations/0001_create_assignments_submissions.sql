-- Migracija 0001: zadaci i predati radovi
CREATE TYPE submission_status AS ENUM ('SUBMITTED', 'CHECKED', 'GRADED');

CREATE TABLE assignments (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id    uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title        varchar(200) NOT NULL,
  description  text,
  deadline     timestamp NOT NULL,
  max_points   integer NOT NULL,
  created_at   timestamp NOT NULL DEFAULT now()
);

CREATE TABLE submissions (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id   uuid NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  student_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  file_name       varchar(255) NOT NULL,
  stored_name     varchar(255) NOT NULL,
  mime_type       varchar(100) NOT NULL,
  file_size       integer NOT NULL,
  extracted_text  text,
  note            varchar(255),
  status          submission_status NOT NULL DEFAULT 'SUBMITTED',
  submitted_at    timestamp NOT NULL DEFAULT now(),
  CONSTRAINT submissions_assignment_student_unique UNIQUE (assignment_id, student_id)
);
