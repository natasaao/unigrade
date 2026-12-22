export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { assignments, courses, submissions } from "@/db/schema";
import { ApiError, handle, readJson } from "@/lib/http";
import { assertManageCourse, assertReadCourse, requireUser } from "@/lib/guard";
import { removeFiles } from "@/lib/upload";

type Ctx = { params: Promise<{ id: string }> };

async function loadAssignment(id: string) {
  const [a] = await db
    .select({
      id: assignments.id, courseId: assignments.courseId, title: assignments.title,
      description: assignments.description, deadline: assignments.deadline,
      maxPoints: assignments.maxPoints, createdAt: assignments.createdAt,
      courseName: courses.name, courseCode: courses.code, professorId: courses.professorId,
      submissionsCount: sql<number>`(select count(*)::int from submissions s where s.assignment_id = ${assignments.id})`,
    })
    .from(assignments)
    .innerJoin(courses, eq(courses.id, assignments.courseId))
    .where(eq(assignments.id, id));
  if (!a) throw new ApiError(404, "Zadatak nije pronadjen");
  return a;
}

export const GET = handle(async (_req: Request, { params }: Ctx) => {
  const me = await requireUser();
  const { id } = await params;
  const a = await loadAssignment(id);
  await assertReadCourse(me, { id: a.courseId, professorId: a.professorId });

  const { courseName, courseCode, professorId, ...rest } = a;
  return NextResponse.json({
    assignment: { ...rest, course: { id: a.courseId, name: courseName, code: courseCode, professorId } },
  });
});

const updateSchema = z.object({
  title: z.string().trim().min(3).max(200).optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  deadline: z.coerce.date().optional(),
  maxPoints: z.coerce.number().int().min(1).max(1000).optional(),
});

export const PUT = handle(async (req: Request, { params }: Ctx) => {
  const me = await requireUser("ADMIN", "PROFESOR");
  const { id } = await params;
  const a = await loadAssignment(id);
  assertManageCourse(me, { professorId: a.professorId });
  const body = updateSchema.parse(await readJson(req));

  await db.update(assignments).set(body).where(eq(assignments.id, id));
  return NextResponse.json({ ok: true });
});

export const DELETE = handle(async (_req: Request, { params }: Ctx) => {
  const me = await requireUser("ADMIN", "PROFESOR");
  const { id } = await params;
  const a = await loadAssignment(id);
  assertManageCourse(me, { professorId: a.professorId });

  const files = await db.select({ n: submissions.storedName }).from(submissions).where(eq(submissions.assignmentId, id));
  await db.delete(assignments).where(eq(assignments.id, id));
  await removeFiles(files.map((f) => f.n));
  return NextResponse.json({ ok: true });
});
