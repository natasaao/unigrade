import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { courses, users } from "@/db/schema";
import type { CourseDto } from "@/shared/types";

// Zajednicki SELECT za predmete (sa brojacima i oznakom da li je tekuci korisnik upisan)
export function courseSelect(userId: string) {
  return db
    .select({
      id: courses.id,
      code: courses.code,
      name: courses.name,
      description: courses.description,
      semester: courses.semester,
      createdAt: courses.createdAt,
      professorId: courses.professorId,
      professorName: users.name,
      studentsCount: sql<number>`(select count(*)::int from enrollments e where e.course_id = ${courses.id})`,
      assignmentsCount: sql<number>`(select count(*)::int from assignments a where a.course_id = ${courses.id})`,
      enrolled: sql<boolean>`exists (select 1 from enrollments e where e.course_id = ${courses.id} and e.student_id = ${userId})`,
    })
    .from(courses)
    .innerJoin(users, eq(users.id, courses.professorId));
}

type CourseRow = {
  id: string; code: string; name: string; description: string | null; semester: string | null;
  createdAt: Date; professorId: string; professorName: string;
  studentsCount: number; assignmentsCount: number; enrolled: boolean;
};

export function toCourseDto(r: CourseRow): CourseDto {
  return {
    id: r.id,
    code: r.code,
    name: r.name,
    description: r.description,
    semester: r.semester,
    professor: { id: r.professorId, name: r.professorName },
    studentsCount: r.studentsCount,
    assignmentsCount: r.assignmentsCount,
    enrolled: r.enrolled,
    createdAt: r.createdAt.toISOString(),
  };
}
