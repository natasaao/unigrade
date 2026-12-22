-- Migracija 0000: kreiranje osnovnih tabela (CREATE TABLE, ENUM, FOREIGN KEY)
CREATE TYPE user_role AS ENUM ('ADMIN', 'PROFESOR', 'STUDENT');

CREATE TABLE users (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        varchar(100) NOT NULL,
  email       varchar(255) NOT NULL UNIQUE,
  pass_hash   varchar(255) NOT NULL,
  role        user_role NOT NULL DEFAULT 'STUDENT',
  created_at  timestamp NOT NULL DEFAULT now()
);

CREATE TABLE courses (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code          varchar(20) NOT NULL UNIQUE,
  name          varchar(150) NOT NULL,
  description   varchar(500),
  professor_id  uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at    timestamp NOT NULL DEFAULT now()
);

CREATE TABLE enrollments (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id   uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  student_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  timestamp NOT NULL DEFAULT now(),
  CONSTRAINT enrollments_course_student_unique UNIQUE (course_id, student_id)
);
