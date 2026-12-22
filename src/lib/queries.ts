import { eq, getTableColumns, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import {
  assignments, courses, grades, plagiarismReports, submissions, users,
} from "@/db/schema";
import { markFromPercent, percentOf, plagiarismLevel } from "@/shared/grading";
import type { PlagiarismReportDto, SubmissionDto } from "@/shared/types";

const { extractedText: _omit, ...submissionColumns } = getTableColumns(submissions);

// Zajednicki upit za radove: rad + student + zadatak + predmet + ocena + skor plagijarizma
export async function querySubmissions(where: SQL | undefined, opts: { showPlagiarism: boolean }) {
  const rows = await db
    .select({
      s: submissionColumns,
      student: { id: users.id, name: users.name, indexNumber: users.indexNumber },
      assignment: { title: assignments.title, maxPoints: assignments.maxPoints },
      course: { id: courses.id, name: courses.name },
      grade: grades,
      score: plagiarismReports.score,
    })
    .from(submissions)
    .innerJoin(users, eq(users.id, submissions.studentId))
    .innerJoin(assignments, eq(assignments.id, submissions.assignmentId))
    .innerJoin(courses, eq(courses.id, assignments.courseId))
    .leftJoin(grades, eq(grades.submissionId, submissions.id))
    .leftJoin(plagiarismReports, eq(plagiarismReports.submissionId, submissions.id))
    .where(where)
    .orderBy(sql`${submissions.submittedAt} desc`);

  return rows.map((r): SubmissionDto => {
    const percent = r.grade ? percentOf(r.grade.points, r.assignment.maxPoints) : 0;
    return {
      id: r.s.id,
      assignmentId: r.s.assignmentId,
      assignmentTitle: r.assignment.title,
      maxPoints: r.assignment.maxPoints,
      courseId: r.course.id,
      courseName: r.course.name,
      student: r.student,
      fileName: r.s.fileName,
      fileSize: r.s.fileSize,
      mimeType: r.s.mimeType,
      note: r.s.note,
      status: r.s.status,
      submittedAt: r.s.submittedAt.toISOString(),
      plagiarismScore: opts.showPlagiarism ? (r.score ?? null) : null,
      grade: r.grade
        ? {
            points: r.grade.points,
            percent,
            mark: markFromPercent(percent),
            comment: r.grade.comment,
            gradedAt: r.grade.gradedAt.toISOString(),
          }
        : null,
    };
  });
}

export function toReportDto(r: typeof plagiarismReports.$inferSelect): PlagiarismReportDto {
  return {
    id: r.id,
    submissionId: r.submissionId,
    score: r.score,
    level: plagiarismLevel(r.score),
    provider: r.provider,
    wordCount: r.wordCount,
    sources: r.sources as PlagiarismReportDto["sources"],
    internalMatches: r.internalMatches as PlagiarismReportDto["internalMatches"],
    createdAt: r.createdAt.toISOString(),
  };
}
