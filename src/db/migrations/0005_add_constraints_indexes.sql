-- Migracija 0005: dodatna ogranicenja (UNIQUE, CHECK) i indeksi
ALTER TABLE users ADD CONSTRAINT users_index_number_unique UNIQUE (index_number);

ALTER TABLE assignments       ADD CONSTRAINT assignments_max_points_positive CHECK (max_points > 0);
ALTER TABLE grades            ADD CONSTRAINT grades_points_non_negative      CHECK (points >= 0);
ALTER TABLE plagiarism_reports ADD CONSTRAINT plagiarism_score_range         CHECK (score >= 0 AND score <= 100);

CREATE INDEX enrollments_student_idx    ON enrollments (student_id);
CREATE INDEX assignments_course_idx     ON assignments (course_id);
CREATE INDEX submissions_assignment_idx ON submissions (assignment_id);
CREATE INDEX submissions_student_idx    ON submissions (student_id);
