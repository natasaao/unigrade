export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { assignments } from "@/db/schema";
import { ApiError, handle, readJson } from "@/lib/http";
import { assertManageCourse, assertReadCourse, loadCourse, requireUser } from "@/lib/guard";

// GET /api/assignments?courseId=...
export const GET = handle(async (req: NextRequest) => {
  const me = await requireUser();
  const courseId = req.nextUrl.searchParams.get("courseId");
  if (!courseId) throw new ApiError(400, "Parametar courseId je obavezan");

  await assertReadCourse(me, await loadCourse(courseId));

  const rows = await db
    .select({
      id: assignments.id,
      courseId: assignments.courseId,
      title: assignments.title,
      description: assignments.description,
      deadline: assignments.deadline,
      maxPoints: assignments.maxPoints,
      createdAt: assignments.createdAt,
      submissionsCount: sql<number>`(select count(*)::int from submissions s where s.assignment_id = ${assignments.id})`,
      mySubmissionId: sql<string | null>`(select s.id from submissions s where s.assignment_id = ${assignments.id} and s.student_id = ${me.id} limit 1)`,
      mySubmissionStatus: sql<string | null>`(select s.status from submissions s where s.assignment_id = ${assignments.id} and s.student_id = ${me.id} limit 1)`,
    })
    .from(assignments)
    .where(eq(assignments.courseId, courseId))
    .orderBy(asc(assignments.deadline));

  const list = rows.map(({ mySubmissionId, mySubmissionStatus, ...a }) => ({
    ...a,
    mySubmission:
      me.role === "STUDENT" && mySubmissionId
        ? { id: mySubmissionId, status: mySubmissionStatus }
        : null,
  }));
  return NextResponse.json({ assignments: list });
});

const createSchema = z.object({
  courseId: z.string().uuid(),
  title: z.string().trim().min(3, "Naslov mora imati bar 3 karaktera").max(200),
  description: z.string().trim().max(5000).optional(),
  deadline: z.coerce.date(),
  maxPoints: z.coerce.number().int().min(1).max(1000).default(100),
});

export const POST = handle(async (req: Request) => {
  const me = await requireUser("ADMIN", "PROFESOR");
  const body = createSchema.parse(await readJson(req));
  assertManageCourse(me, await loadCourse(body.courseId));

  const [created] = await db
    .insert(assignments)
    .values({
      courseId: body.courseId, title: body.title, description: body.description || null,
      deadline: body.deadline, maxPoints: body.maxPoints,
    })
    .returning({ id: assignments.id });
  return NextResponse.json({ id: created.id }, { status: 201 });
});
