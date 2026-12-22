import {
  pgTable, pgEnum, uuid, varchar, text, integer, real, timestamp, jsonb, boolean,
  unique, check, index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const userRole = pgEnum("user_role", ["ADMIN", "PROFESOR", "STUDENT"]);
export const submissionStatus = pgEnum("submission_status", ["SUBMITTED", "CHECKED", "GRADED"]);

// 1. Korisnici
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 100 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passHash: varchar("pass_hash", { length: 255 }).notNull(),
  role: userRole("role").notNull().default("STUDENT"),
  indexNumber: varchar("index_number", { length: 20 }).unique(),
  mustChangePassword: boolean("must_change_password").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// 2. Predmeti
export const courses = pgTable("courses", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: varchar("code", { length: 20 }).notNull().unique(),
  name: varchar("name", { length: 150 }).notNull(),
  description: text("description"),
  semester: varchar("semester", { length: 20 }),
  professorId: uuid("professor_id").notNull().references(() => users.id, { onDelete: "restrict" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// 3. Upisi studenata na predmet (N:M)
export const enrollments = pgTable("enrollments", {
  id: uuid("id").primaryKey().defaultRandom(),
  courseId: uuid("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
  studentId: uuid("student_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  unique("enrollments_course_student_unique").on(t.courseId, t.studentId),
  index("enrollments_student_idx").on(t.studentId),
]);

// 4. Zadaci
export const assignments = pgTable("assignments", {
  id: uuid("id").primaryKey().defaultRandom(),
  courseId: uuid("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description"),
  deadline: timestamp("deadline").notNull(),
  maxPoints: integer("max_points").notNull().default(100),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  check("assignments_max_points_positive", sql`${t.maxPoints} > 0`),
  index("assignments_course_idx").on(t.courseId),
]);

// 5. Predati radovi
export const submissions = pgTable("submissions", {
  id: uuid("id").primaryKey().defaultRandom(),
  assignmentId: uuid("assignment_id").notNull().references(() => assignments.id, { onDelete: "cascade" }),
  studentId: uuid("student_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  fileName: varchar("file_name", { length: 255 }).notNull(),
  storedName: varchar("stored_name", { length: 255 }).notNull(),
  mimeType: varchar("mime_type", { length: 100 }).notNull(),
  fileSize: integer("file_size").notNull(),
  extractedText: text("extracted_text"),
  note: text("note"),
  status: submissionStatus("status").notNull().default("SUBMITTED"),
  submittedAt: timestamp("submitted_at").notNull().defaultNow(),
}, (t) => [
  unique("submissions_assignment_student_unique").on(t.assignmentId, t.studentId),
  index("submissions_assignment_idx").on(t.assignmentId),
  index("submissions_student_idx").on(t.studentId),
]);

// 6. Izvestaji o plagijarizmu (1:1 sa radom)
export const plagiarismReports = pgTable("plagiarism_reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  submissionId: uuid("submission_id").notNull().unique().references(() => submissions.id, { onDelete: "cascade" }),
  score: real("score").notNull(),
  provider: varchar("provider", { length: 50 }).notNull(),
  wordCount: integer("word_count").notNull().default(0),
  sources: jsonb("sources").notNull().default(sql`'[]'::jsonb`),
  internalMatches: jsonb("internal_matches").notNull().default(sql`'[]'::jsonb`),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  check("plagiarism_score_range", sql`${t.score} >= 0 AND ${t.score} <= 100`),
]);

// 7. Ocene (1:1 sa radom)
export const grades = pgTable("grades", {
  id: uuid("id").primaryKey().defaultRandom(),
  submissionId: uuid("submission_id").notNull().unique().references(() => submissions.id, { onDelete: "cascade" }),
  points: integer("points").notNull(),
  comment: text("comment"),
  gradedBy: uuid("graded_by").references(() => users.id, { onDelete: "set null" }),
  gradedAt: timestamp("graded_at").notNull().defaultNow(),
}, (t) => [
  check("grades_points_non_negative", sql`${t.points} >= 0`),
]);
